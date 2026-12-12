import { defineFunction } from '@aws-amplify/backend'

export const generateLevel = defineFunction({
  name: 'generate-level',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID ?? '',
  },
})
