/**
 * Unit tests for Controller, PoolConfig, and PoolStatus.
 * Run after `npm run build`.
 */

const { describe, it } = require('node:test')
const assert = require('node:assert')
const {
  Controller,
  ControllerError,
  PoolConfig,
  PoolStatus,
  PoolCircuit,
} = require('../dist/controller.js')

describe('Controller', () => {
  it('exposes expected heat mode constants', () => {
    assert.strictEqual(Controller.HEAT_MODE_OFF, 0)
    assert.strictEqual(Controller.HEAT_MODE_SOLAR, 1)
    assert.strictEqual(Controller.HEAT_MODE_SOLAR_PREFERRED, 2)
    assert.strictEqual(Controller.HEAT_MODE_HEAT_PUMP, 3)
    assert.strictEqual(Controller.HEAT_MODE_UNCHANGED, 4)
  })

  it('exposes pool and spa circuit IDs', () => {
    assert.strictEqual(Controller.SPA_CIRCUIT_ID, 500)
    assert.strictEqual(Controller.POOL_CIRCUIT_ID, 505)
  })
})

describe('ControllerError', () => {
  it('is an Error subclass', () => {
    const err = new ControllerError('test')
    assert.ok(err instanceof Error)
    assert.ok(err instanceof ControllerError)
    assert.strictEqual(err.message, 'test')
  })
})

describe('PoolConfig', () => {
  it('parses gateway name into deviceId', () => {
    const config = new PoolConfig('Pentair: AA-BB-CC', '5.0.0', {
      degC: true,
      minSetPoint: [20, 35],
      maxSetPoint: [35, 40],
      bodyArray: [
        { circuitId: 505, name: 'Pool' },
        { circuitId: 500, name: 'Spa' },
      ],
    })
    assert.strictEqual(config.deviceId, 'AA-BB-CC')
    assert.strictEqual(config.gatewayName, 'Pentair: AA-BB-CC')
  })

  it('sets hasPool and hasSpa from bodyArray circuit IDs', () => {
    const withBoth = new PoolConfig('Pentair: X', '1.0', {
      degC: false,
      minSetPoint: [50, 80],
      maxSetPoint: [90, 104],
      bodyArray: [
        { circuitId: 505, name: 'Pool' },
        { circuitId: 500, name: 'Spa' },
      ],
    })
    assert.strictEqual(withBoth.hasPool, true)
    assert.strictEqual(withBoth.hasSpa, true)

    const poolOnly = new PoolConfig('Pentair: Y', '1.0', {
      degC: false,
      minSetPoint: [50, 80],
      maxSetPoint: [90, 104],
      bodyArray: [{ circuitId: 505, name: 'Pool' }],
    })
    assert.strictEqual(poolOnly.hasPool, true)
    assert.strictEqual(poolOnly.hasSpa, false)
  })

  it('reads temperature scale and set points', () => {
    const config = new PoolConfig('Pentair: X', '5.0', {
      degC: true,
      minSetPoint: [18, 32],
      maxSetPoint: [32, 40],
      bodyArray: [
        { circuitId: 505, name: 'Pool' },
        { circuitId: 500, name: 'Spa' },
      ],
    })
    assert.strictEqual(config.isCelsius, true)
    assert.strictEqual(config.poolMinSetPoint, 18)
    assert.strictEqual(config.poolMaxSetPoint, 32)
    assert.strictEqual(config.spaMinSetPoint, 32)
    assert.strictEqual(config.spaMaxSetPoint, 40)
  })

  it('builds circuits list from bodyArray', () => {
    const config = new PoolConfig('Pentair: X', '1.0', {
      degC: false,
      minSetPoint: [50, 80],
      maxSetPoint: [90, 104],
      bodyArray: [
        { circuitId: 505, name: 'Pool' },
        { circuitId: 500, name: 'Spa' },
        { circuitId: 1, name: 'Light' },
      ],
    })
    assert.strictEqual(config.circuits.length, 3)
    assert.ok(config.circuits[0] instanceof PoolCircuit)
    assert.strictEqual(config.circuits[0].id, 505)
    assert.strictEqual(config.circuits[0].name, 'Pool')
    assert.strictEqual(config.circuits[2].id, 1)
    assert.strictEqual(config.circuits[2].name, 'Light')
  })
})

describe('PoolStatus', () => {
  function makeStatus(overrides = {}) {
    return new PoolStatus({
      circuitArray: [
        { id: 505, state: 1 },
        { id: 500, state: 0 },
        { id: 1, state: 1 },
      ],
      currentTemp: [26, 38],
      setPoint: [27, 39],
      heatMode: [0, 3],
      heatStatus: [0, 1],
      airTemp: 22,
      isPoolActive: () => true,
      isSpaActive: () => false,
      ...overrides,
    })
  }

  it('builds circuitState map from circuitArray', () => {
    const status = makeStatus()
    assert.strictEqual(status.circuitState.get(505), 1)
    assert.strictEqual(status.circuitState.get(500), 0)
    assert.strictEqual(status.circuitState.get(1), 1)
  })

  it('reads pool and spa temperatures and set points', () => {
    const status = makeStatus()
    assert.strictEqual(status.poolTemperature, 26)
    assert.strictEqual(status.spaTemperature, 38)
    assert.strictEqual(status.poolSetPoint, 27)
    assert.strictEqual(status.spaSetPoint, 39)
    assert.strictEqual(status.airTemperature, 22)
  })

  it('reads heat mode and heating state', () => {
    const status = makeStatus()
    assert.strictEqual(status.poolHeatMode, 0)
    assert.strictEqual(status.spaHeatMode, 3)
    assert.strictEqual(status.isPoolHeating, false)
    assert.strictEqual(status.isSpaHeating, true)
  })

  it('derives hasPool/hasSpa and active state from circuit array', () => {
    const status = makeStatus({
      isPoolActive: () => true,
      isSpaActive: () => false,
    })
    assert.strictEqual(status.hasPool, true)
    assert.strictEqual(status.hasSpa, true)
    assert.strictEqual(status.isPoolActive, true)
    assert.strictEqual(status.isSpaActive, false)
  })
})
