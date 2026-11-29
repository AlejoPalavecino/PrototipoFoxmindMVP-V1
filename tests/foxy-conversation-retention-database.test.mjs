import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { purgeDeletedFoxyConversations } from '../apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts';

// S8, second slice (2026-11-29): a Foxy conversation deleted more than 30 days ago is purged with what only it holds;
// a recent delete, a live conversation and anything that cannot be removed (publication, visual, active turn,
// attachment still holding bytes) keep the whole conversation.

// Every table with a foreign-key path to foxy_conversations, reviewed for this purge. A new one must be added here
// and handled (purged or made an exclusion) before the purge can be trusted.
const REVIEWED = ['foxy_chat_attachment_links', 'foxy_conversation_requests', 'foxy_private_asset_commands',
  'foxy_publication_command_requests', 'foxy_publication_confirm_requests', 'foxy_publications', 'foxy_resource_requests', 'foxy_resources',
  'foxy_turns', 'foxy_visual_assets', 'foxy_visual_jobs'];

const hex = 'a'.repeat(64);

test('PostgreSQL: deleted Foxy conversations are purged after 30 days unless something must outlive them', { timeout: 180000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const sql = async (text, ...values) => (await pool.query(text, values)).rows;
    const owner = randomUUID();
    await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Cuenta','Sintetica','fixture',now(),'teacher')`, owner, `${owner}@example.test`);

    const reachable = (await sql(`WITH RECURSIVE refs(child) AS (
        SELECT conrelid::regclass::text FROM pg_constraint WHERE contype='f' AND confrelid='foxy_conversations'::regclass
        UNION SELECT c.conrelid::regclass::text FROM pg_constraint c JOIN refs r ON c.confrelid=r.child::regclass WHERE c.contype='f')
      SELECT DISTINCT child FROM refs ORDER BY child`)).map(row => row.child);
    assert.deepEqual(reachable, REVIEWED, 'tables reaching foxy_conversations by foreign key');

    const conversation = async deletedDaysAgo => {
      const id = randomUUID();
      await sql(`INSERT INTO foxy_conversations(id,owner_id,title,context_kind,revision,deleted_at)
        VALUES($1,$2,'Chat sintético','GENERAL',1,$3::timestamptz)`, id, owner,
      deletedDaysAgo === null ? null : new Date(Date.now() - deletedDaysAgo * 86400000));
      return id;
    };
    let sequence = 0;
    const turn = async (conversationId, state = 'READY') => {
      const id = randomUUID();
      const ready = state === 'READY' ? "'{}'" : 'NULL';
      await sql(`INSERT INTO foxy_turns(id,owner_id,conversation_id,request_id,input_hash,sequence,state,purpose,message_text,snapshot,metadata,
        conversation_revision,answer,reference_map,source_report)
        VALUES($1,$2,$3,gen_random_uuid(),$4,$5,$6,'CHAT','Hola','{}','{}',1,${ready},${ready},${ready})`, id, owner, conversationId, hex, ++sequence, state);
      return id;
    };
    const resource = async (conversationId, turnId) => {
      const id = randomUUID();
      await sql(`INSERT INTO foxy_resources(id,owner_id,conversation_id,source_turn_id,title,markdown) VALUES($1,$2,$3,$4,'Recurso','Texto')`,
        id, owner, conversationId, turnId);
      await sql(`INSERT INTO foxy_resource_requests(owner_id,request_id,resource_id,input_hash,result) VALUES($1,gen_random_uuid(),$2,$3,'{}')`,
        owner, id, hex);
      return id;
    };
    const attachment = async (conversationId, { cleaned }) => {
      const id = randomUUID();
      await sql(`INSERT INTO chat_attachments(id,owner_id,conversation_id,name,extension,size_bytes,digest,save_to_folder,ready_at,cleaned_at,cleanup_claimed_at)
        VALUES($1,$2,$3,'apunte.pdf','pdf',10,$4,false,now(),$5,$5)`, id, owner, conversationId, hex, cleaned ? new Date() : null);
      await sql('INSERT INTO foxy_chat_attachment_links(conversation_id,attachment_id,owner_id) VALUES($1,$2,$3)', conversationId, id, owner);
      return id;
    };
    // Rows that only need to exist to block the purge; their own parents are irrelevant, so FK triggers are off.
    const blocking = async text => {
      const client = await pool.connect();
      try { await client.query('SET session_replication_role = replica'); await client.query(text); }
      finally { await client.query('RESET session_replication_role'); client.release(); }
    };

    // Purged: deleted 40 days ago, with a finished turn, a resource, a request, and an emptied attachment.
    const old = await conversation(40);
    const oldTurn = await turn(old);
    await turn(old, 'FAILED');
    const oldResource = await resource(old, oldTurn);
    await sql(`INSERT INTO foxy_conversation_requests(owner_id,request_id,input_hash,conversation_id) VALUES($1,gen_random_uuid(),$2,$3)`, owner, hex, old);
    const emptied = await attachment(old, { cleaned: true });
    // Carried into a live conversation: the old link goes, the attachment and its live link stay.
    const live = await conversation(null);
    const carried = await attachment(old, { cleaned: false });
    await sql('INSERT INTO foxy_chat_attachment_links(conversation_id,attachment_id,owner_id) VALUES($1,$2,$3)', live, carried, owner);

    // Kept: recent delete, live, active turn, publication, visual asset, visual job, attachment still holding bytes.
    const recent = await conversation(5);
    await turn(recent);
    const active = await conversation(40);
    await turn(active, 'QUEUED');
    const published = await conversation(40);
    const publishedResource = await resource(published, await turn(published));
    await blocking(`INSERT INTO foxy_publications(id,owner_id,request_id,input_hash,resource_id,resource_revision,snapshot_markdown,snapshot_title,classroom_id,title)
      VALUES(gen_random_uuid(),'${owner}',gen_random_uuid(),'${hex}','${publishedResource}',0,'Texto','Recurso',gen_random_uuid(),'Recurso')`);
    const visual = await conversation(40), asset = randomUUID();
    await blocking(`INSERT INTO foxy_visual_assets(id,owner_id,conversation_id,request_id,input_hash,conversation_revision,kind,aspect_ratio,reserved_bytes,charge_bytes,storage_key)
      VALUES('${asset}','${owner}','${visual}',gen_random_uuid(),'${hex}',1,'IMAGE','1:1',1,1,'foxy-assets/${owner}/${asset}')`);
    const holding = await conversation(40);
    const unclean = await attachment(holding, { cleaned: false });

    const transaction = async work => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work({ query: async (text, ...values) => (await client.query(text, values)).rows });
        await client.query('COMMIT');
        return result;
      } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    };
    // A failing conversation is skipped for the pass and does not stop the next one.
    let calls = 0;
    const flaky = work => (++calls === 1 ? transaction(async tx => { await work(tx); throw new Error('synthetic failure'); }) : transaction(work));
    assert.equal(await purgeDeletedFoxyConversations(flaky, 10), 0, 'the only candidate failed and is not retried in the same pass');
    // Eligibility lives in the candidate query: the ineligible conversations never reach a delete attempt, so the pass
    // takes exactly one purge and one empty search.
    let attempts = 0;
    const counted = work => { attempts++; return transaction(work); };
    assert.equal(await purgeDeletedFoxyConversations(counted, 10), 1);
    assert.equal(attempts, 2, 'no transaction is spent on a conversation that cannot be purged');
    assert.equal(await purgeDeletedFoxyConversations(transaction, 10), 0, 'nothing else is eligible');

    const ids = async table => (await sql(`SELECT conversation_id AS id FROM ${table} WHERE owner_id=$1`, owner)).map(row => row.id);
    const conversations = (await sql('SELECT id FROM foxy_conversations WHERE owner_id=$1', owner)).map(row => row.id);
    assert.deepEqual(new Set(conversations), new Set([live, recent, active, published, visual, holding]));
    for (const table of ['foxy_turns', 'foxy_resources', 'foxy_conversation_requests', 'foxy_chat_attachment_links'])
      assert.ok(!(await ids(table)).includes(old), `${table} rows of the purged conversation are gone`);
    assert.equal((await sql('SELECT 1 FROM foxy_resource_requests WHERE resource_id=$1', oldResource)).length, 0);
    const attachments = (await sql('SELECT id FROM chat_attachments WHERE owner_id=$1', owner)).map(row => row.id);
    assert.ok(!attachments.includes(emptied), 'the emptied tombstone is removed');
    assert.ok(attachments.includes(carried) && attachments.includes(unclean), 'attachments still holding bytes are kept');
    assert.deepEqual((await sql('SELECT conversation_id FROM foxy_chat_attachment_links WHERE attachment_id=$1', carried)).map(row => row.conversation_id), [live]);
    assert.equal((await sql('SELECT 1 FROM foxy_resources WHERE id=$1', publishedResource)).length, 1, 'a published resource survives');

    await assert.rejects(purgeDeletedFoxyConversations(transaction, 0), /INVALID_RETENTION_LIMIT/u);
  });
});
