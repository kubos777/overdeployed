import { defineData, a, type ClientSchema } from '@aws-amplify/backend'
import { submitDeploy } from '../functions/submit-deploy/resource'
import { generateLevel } from '../functions/generate-level/resource'

const schema = a.schema({
  PlayerProfile: a
    .model({
      userId: a.string().required(),
      nickname: a.string().required(),
      color: a.string().required(),
      skin: a.string().required(),
      hintsUnlocked: a.string().array(),
    })
    .identifier(['userId'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub')]),

  LevelProgress: a
    .model({
      userId: a.string().required(),
      levelId: a.string().required(),
      bestStars: a.integer().required(),
      bestScore: a.integer().required(),
      attempts: a.integer().required(),
    })
    .identifier(['userId', 'levelId'])
    .authorization((allow) => [allow.ownerDefinedIn('userId').identityClaim('sub').to(['read'])]),

  LeaderboardEntry: a
    .model({
      levelId: a.string().required(),
      userId: a.string().required(),
      nickname: a.string().required(),
      color: a.string().required(),
      score: a.integer().required(),
    })
    .identifier(['levelId', 'userId'])
    .secondaryIndexes((index) => [
      index('levelId').sortKeys(['score']).queryField('listLeaderboardByScore'),
    ])
    .authorization((allow) => [allow.authenticated().to(['read'])]),

  GeneratedLevel: a
    .model({
      cacheKey: a.string().required(),
      levelId: a.string().required(),
      topic: a.string().required(),
      difficulty: a.integer().required(),
      publicSpec: a.string().required(),
    })
    .identifier(['cacheKey'])
    .authorization((allow) => [allow.authenticated().to(['read'])]),

  CoopRoom: a
    .model({
      code: a.string().required(),
      hostUserId: a.string().required(),
      levelId: a.string().required(),
      status: a.string().required(),
      membersJson: a.string().required(),
      placementsJson: a.string().required(),
      hintsJson: a.string().required(),
      startedAt: a.string(),
      updatedAt: a.string(),
    })
    .identifier(['code'])
    .authorization((allow) => [allow.authenticated()]),

  RoomEvent: a.customType({
    roomCode: a.string().required(),
    senderId: a.string().required(),
    kind: a.string().required(),
    payloadJson: a.string().required(),
    sentAt: a.string().required(),
  }),

  DeployResult: a.customType({
    stars: a.integer().required(),
    score: a.integer().required(),
    correct: a.integer().required(),
    total: a.integer().required(),
    wrongSlotIds: a.string().array().required(),
    isNewBest: a.boolean().required(),
  }),

  publishRoomEvent: a
    .mutation()
    .arguments({
      roomCode: a.string().required(),
      senderId: a.string().required(),
      kind: a.string().required(),
      payloadJson: a.string().required(),
      sentAt: a.string().required(),
    })
    .returns(a.ref('RoomEvent'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.custom({ entry: './resolvers/publish-room-event.js' })),

  onRoomEvent: a
    .subscription()
    .for(a.ref('publishRoomEvent'))
    .arguments({
      roomCode: a.string().required(),
    })
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.custom({ entry: './resolvers/on-room-event.js' })),

  submitDeploy: a
    .mutation()
    .arguments({
      levelId: a.string().required(),
      placementsJson: a.string().required(),
      elapsedSec: a.integer().required(),
      failedDeploys: a.integer().required(),
      roomCode: a.string(),
    })
    .returns(a.ref('DeployResult'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(submitDeploy)),

  generateLevel: a
    .mutation()
    .arguments({
      topic: a.string().required(),
      difficulty: a.integer().required(),
      seed: a.integer().required(),
    })
    .returns(a.string().required())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(generateLevel)),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
})
