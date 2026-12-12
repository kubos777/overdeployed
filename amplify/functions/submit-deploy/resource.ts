import { defineFunction } from '@aws-amplify/backend'

export const submitDeploy = defineFunction({
  name: 'submit-deploy',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 15,
  memoryMB: 256,
})
