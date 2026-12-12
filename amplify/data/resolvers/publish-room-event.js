export function request(ctx) {
  const identity = ctx.identity
  const senderId = identity && identity.sub ? identity.sub : ctx.arguments.senderId
  return {
    payload: {
      roomCode: ctx.arguments.roomCode,
      senderId,
      kind: ctx.arguments.kind,
      payloadJson: ctx.arguments.payloadJson,
      sentAt: ctx.arguments.sentAt,
    },
  }
}

export function response(ctx) {
  return ctx.result
}
