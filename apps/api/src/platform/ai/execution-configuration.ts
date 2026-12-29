import type { AiConfiguration } from './configuration-types.ts';
import type { AiExecutionTask, AiExecutionSnapshot, AiProfileName } from '../../../../../src/core/contracts/ai-execution.ts';
import { defaultExecutionSnapshot, parseExecutionSnapshot } from './execution-snapshot.ts';
import { recommendedProfilePatches } from './recommended-profiles.ts';
import { aiTasks, executionFailure } from './text-profiles.ts';
import { isRecord } from '../../../../../src/core/domain/shared/record.ts';

export function readExecutionConfiguration(configuration: AiConfiguration, env: Record<string, string | undefined>): AiConfiguration {
  const enabled = env.AI_ANTHROPIC_ENABLED;
  if (enabled !== undefined && enabled !== 'true' && enabled !== 'false') throw executionFailure();
  if (enabled === 'true') {
    const key = env.AI_ANTHROPIC_API_KEY;
    if (!key?.trim() || /[\u0000-\u001f\u007f]/u.test(key)) throw executionFailure();
    configuration.anthropicApiKey = key.trim();
  }
  // Sin perfiles propios, habilitar Claude aplica la tabla medida; `AI_TEXT_PROFILES_JSON` la reemplaza entera.
  if (env.AI_TEXT_PROFILES_JSON === undefined && enabled !== 'true') return configuration;
  try {
    if (Buffer.byteLength(env.AI_TEXT_PROFILES_JSON ?? '') > 20_000) throw executionFailure();
    const input: unknown = env.AI_TEXT_PROFILES_JSON === undefined
      ? recommendedProfilePatches(configuration.maxInputTokens) : JSON.parse(env.AI_TEXT_PROFILES_JSON);
    if (!isRecord(input)) throw executionFailure();
    const profiles: Partial<Record<AiProfileName, AiExecutionSnapshot>> = {};
    const allowed = ['provider', 'model', 'profileVersion', 'maxInputTokens', 'maxOutputTokens', 'deadlineMs', 'inputUsdPerMillion', 'outputUsdPerMillion'];
    for (const [name, value] of Object.entries(input)) {
      const task = (name === 'study_chat' ? 'study' : name) as AiExecutionTask;
      if (!aiTasks.includes(task) || !isRecord(value)
        || Object.keys(value).some(key => !allowed.includes(key))) throw executionFailure();
      const base = defaultExecutionSnapshot(configuration, task), patch = value as Record<string, unknown>;
      const profile = parseExecutionSnapshot({ ...base, ...patch, profileId: `${name.replace('_', '-')}-configured` }, task);
      if ((profile.provider !== base.provider || profile.model !== base.model)
        && (!Object.hasOwn(patch, 'inputUsdPerMillion') || !Object.hasOwn(patch, 'outputUsdPerMillion'))) throw executionFailure();
      if (profile.provider === 'anthropic' && !configuration.anthropicApiKey) throw executionFailure();
      profiles[name as AiProfileName] = profile;
    }
    configuration.executionProfiles = profiles;
    return configuration;
  } catch { throw executionFailure(); }
}
