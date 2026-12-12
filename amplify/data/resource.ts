import { defineData, a } from '@aws-amplify/backend'

const schema = a.schema({
  PlayerProfile: a
    .model({
      userId: a.string().required(),
      nickname: a.string().required(),
      color: a.string().required(),
    })
    .authorization((allow) => [allow.owner()]),

  LevelProgress: a
    .model({
      userId: a.string().required(),
      levelId: a.string().required(),
      stars: a.integer().required(),
      score: a.integer().required(),
    })
    .authorization((allow) => [allow.owner()]),

  LeaderboardEntry: a
    .model({
      userId: a.string().required(),
      nickname: a.string().required(),
      levelId: a.string().required(),
      score: a.integer().required(),
    })
    .authorization((allow) => [allow.authenticated().to(['read']), allow.owner()]),

  GeneratedLevel: a
    .model({
      levelId: a.string().required(),
      spec: a.string().required(),
    })
    .authorization((allow) => [allow.authenticated().to(['read'])]),
})

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
})
