import express from 'express'
import { createApp } from './src/app.js'
import { createMysqlStore } from './src/store.js'

export default createApp({ app: express(), store: createMysqlStore() })
