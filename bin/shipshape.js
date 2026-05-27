#!/usr/bin/env node

import { runDoneInspector } from '../src/main.js'

runDoneInspector(process.argv.slice(2)).catch((error) => {
  console.error(`shipshape tripped before inspection: ${error.message}`)
  process.exitCode = 2
})
