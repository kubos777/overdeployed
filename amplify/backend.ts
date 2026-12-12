import { defineBackend } from '@aws-amplify/backend'
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as iam from 'aws-cdk-lib/aws-iam'
import { RemovalPolicy } from 'aws-cdk-lib'
import { auth } from './auth/resource'
import { data } from './data/resource'
import { generateLevel } from './functions/generate-level/resource'
import { submitDeploy } from './functions/submit-deploy/resource'

const backend = defineBackend({
  auth,
  data,
  submitDeploy,
  generateLevel,
})

// 1. Stack de datos sensibles y control de abuso (sin acceso AppSync, solo IAM)
const secureStack = backend.createStack('SecureInfra')

const levelAnswersTable = new dynamodb.Table(secureStack, 'LevelAnswersTable', {
  partitionKey: { name: 'levelId', type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  encryption: dynamodb.TableEncryption.AWS_MANAGED,
  removalPolicy: RemovalPolicy.DESTROY,
})

const rateLimitTable = new dynamodb.Table(secureStack, 'RateLimitTable', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'ttl',
  removalPolicy: RemovalPolicy.DESTROY,
})

// 2. Permisos mínimos y variables de entorno para Lambdas (viven en el stack 'data')
const { tables } = backend.data.resources
const playerProfileTable = tables.PlayerProfile
const levelProgressTable = tables.LevelProgress
const leaderboardTable = tables.LeaderboardEntry
const generatedLevelTable = tables.GeneratedLevel
const coopRoomTable = tables.CoopRoom

const submitFn = backend.submitDeploy.resources.lambda
const generateFn = backend.generateLevel.resources.lambda

levelAnswersTable.grantReadData(submitFn)
coopRoomTable.grantReadData(submitFn)
playerProfileTable.grantReadData(submitFn)
levelProgressTable.grantReadWriteData(submitFn)
leaderboardTable.grantReadWriteData(submitFn)

backend.submitDeploy.addEnvironment('LEVEL_ANSWERS_TABLE', levelAnswersTable.tableName)
backend.submitDeploy.addEnvironment('COOP_ROOM_TABLE', coopRoomTable.tableName)
backend.submitDeploy.addEnvironment('PLAYER_PROFILE_TABLE', playerProfileTable.tableName)
backend.submitDeploy.addEnvironment('LEVEL_PROGRESS_TABLE', levelProgressTable.tableName)
backend.submitDeploy.addEnvironment('LEADERBOARD_TABLE', leaderboardTable.tableName)

levelAnswersTable.grantReadWriteData(generateFn)
rateLimitTable.grantReadWriteData(generateFn)
generatedLevelTable.grantReadWriteData(generateFn)

backend.generateLevel.addEnvironment('LEVEL_ANSWERS_TABLE', levelAnswersTable.tableName)
backend.generateLevel.addEnvironment('RATE_LIMIT_TABLE', rateLimitTable.tableName)
backend.generateLevel.addEnvironment('GENERATED_LEVEL_TABLE', generatedLevelTable.tableName)

const bedrockModelId = (process.env.BEDROCK_MODEL_ID ?? '').trim()
if (bedrockModelId) {
  const baseModelId = bedrockModelId.replace(/^(us|eu|ap)\./, '')
  const resources = [`arn:aws:bedrock:*::foundation-model/${baseModelId}`]
  if (bedrockModelId !== baseModelId) {
    resources.push(`arn:aws:bedrock:*:*:inference-profile/${bedrockModelId}`)
  }
  generateFn.addToRolePolicy(
    new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources,
    }),
  )
}

// 3. Observabilidad (depende únicamente de los recursos ya creados en 'data')
const obsStack = backend.createStack('Observability')

const totalErrors = new cloudwatch.MathExpression({
  expression: 'e1 + e2',
  usingMetrics: {
    e1: submitFn.metricErrors(),
    e2: generateFn.metricErrors(),
  },
  label: 'Total Lambda Errors',
})

new cloudwatch.Alarm(obsStack, 'LambdaErrorsAlarm', {
  alarmName: 'AWSArchitectQuestLambdaErrors',
  alarmDescription: 'Alerta cuando las Lambdas acumulan >= 5 errores en 5 minutos',
  metric: totalErrors,
  threshold: 5,
  evaluationPeriods: 1,
  comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
  treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
})
