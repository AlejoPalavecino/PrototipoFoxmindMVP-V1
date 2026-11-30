type Purpose = "verification" | "recovery" | "deletion";
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]!);

const messages: Record<Purpose, { path: string; subject: string; instruction: string; lifetime: string; action: string; notice: string }> = {
  verification: { path: "/verify-email", subject: "Verifica tu correo en FoxMind", instruction: "Confirma tu correo para usar FoxMind.",
    lifetime: "Este enlace vence en 1 hora.", action: "Verificar mi correo", notice: "Si no solicitaste este mensaje, puedes ignorarlo." },
  recovery: { path: "/recover-password", subject: "Recupera tu acceso a FoxMind", instruction: "Elige una nueva contraseña para recuperar tu acceso a FoxMind.",
    lifetime: "Este enlace vence en 15 minutos.", action: "Recuperar mi acceso", notice: "Si no solicitaste este mensaje, puedes ignorarlo." },
  // Account deletion (S8, C): the only use of the address after the request, before the purge anonymizes it.
  deletion: { path: "/cancel-account-deletion", subject: "Pediste eliminar tu cuenta de FoxMind",
    instruction: "Tu cuenta quedó bloqueada y se eliminará en 14 días. Si cambiaste de idea, puedes cancelar el pedido.",
    lifetime: "Este enlace vence en 14 días, cuando se elimine la cuenta.", action: "Cancelar la eliminación",
    notice: "Si no pediste eliminar tu cuenta, usa el enlace para cancelarlo y cambia tu contraseña." },
};

export function accountMessage(purpose: Purpose, appOrigin: string, token: string) {
  const message = messages[purpose];
  const link = `${appOrigin}${message.path}#token=${token}`;
  return {
    subject: message.subject,
    text: `${message.instruction}\n\n${link}\n\n${message.lifetime}\n${message.notice}`,
    html: `<!doctype html><html lang="es"><body><h1>${message.subject}</h1><p>${message.instruction}</p><p><a href="${escapeHtml(link)}">${message.action}</a></p><p>${message.lifetime}</p><p>${message.notice}</p></body></html>`,
  };
}
