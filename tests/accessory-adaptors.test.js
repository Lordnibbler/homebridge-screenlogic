/**
 * Unit tests for accessory adaptors (generateUUID, sameContext, makeAdaptor).
 * Run after `npm run build`.
 */

const { describe, it } = require('node:test')
const assert = require('node:assert')
const TemperatureAccessory = require('../dist/temperatureAccessory.js').TemperatureAccessory
const CircuitAccessory = require('../dist/circuitAccessory.js').CircuitAccessory
const ThermostatAccessory = require('../dist/thermostatAccessory.js').ThermostatAccessory
const SetColorAccessory = require('../dist/setColorAccessory.js').SetColorAccessory

function mockPlatform() {
  return {
    generateUUID: (salt) => 'uuid-' + salt,
  }
}

describe('TemperatureAccessory adaptor', () => {
  it('generateUUID uses temp: prefix and context type', () => {
    const platform = mockPlatform()
    assert.strictEqual(
      TemperatureAccessory.generateUUID(platform, { type: 'Pool', displayName: 'Pool' }),
      'uuid-temp:Pool',
    )
    assert.strictEqual(
      TemperatureAccessory.generateUUID(platform, { type: 'Spa', displayName: 'Spa' }),
      'uuid-temp:Spa',
    )
    assert.strictEqual(
      TemperatureAccessory.generateUUID(platform, { type: 'Air', displayName: 'Air' }),
      'uuid-temp:Air',
    )
  })

  it('sameContext compares displayName and type', () => {
    const a = { displayName: 'Pool', type: 'Pool' }
    const b = { displayName: 'Pool', type: 'Pool' }
    const c = { displayName: 'Spa', type: 'Spa' }
    assert.strictEqual(TemperatureAccessory.sameContext(a, b), true)
    assert.strictEqual(TemperatureAccessory.sameContext(a, c), false)
  })

  it('makeAdaptor returns adaptor with generateUUID, sameContext, factory', () => {
    const adaptor = TemperatureAccessory.makeAdaptor()
    assert.strictEqual(typeof adaptor.generateUUID, 'function')
    assert.strictEqual(typeof adaptor.sameContext, 'function')
    assert.strictEqual(typeof adaptor.factory, 'function')
  })
})

describe('CircuitAccessory adaptor', () => {
  it('generateUUID uses switch: prefix and displayName', () => {
    const platform = mockPlatform()
    assert.strictEqual(
      CircuitAccessory.generateUUID(platform, { displayName: 'Pool Light', id: 1 }),
      'uuid-switch:Pool Light',
    )
  })

  it('sameContext compares displayName and id', () => {
    assert.strictEqual(
      CircuitAccessory.sameContext(
        { displayName: 'Light', id: 1 },
        { displayName: 'Light', id: 1 },
      ),
      true,
    )
    assert.strictEqual(
      CircuitAccessory.sameContext(
        { displayName: 'Light', id: 1 },
        { displayName: 'Light', id: 2 },
      ),
      false,
    )
  })

  it('makeAdaptor returns adaptor with all methods', () => {
    const adaptor = CircuitAccessory.makeAdaptor()
    assert.strictEqual(typeof adaptor.generateUUID, 'function')
    assert.strictEqual(typeof adaptor.sameContext, 'function')
    assert.strictEqual(typeof adaptor.factory, 'function')
  })
})

describe('ThermostatAccessory adaptor', () => {
  it('generateUUID uses switch: prefix and displayName', () => {
    const platform = mockPlatform()
    assert.strictEqual(
      ThermostatAccessory.generateUUID(platform, {
        displayName: 'Pool Heater',
        bodyType: 0,
        minSetPoint: 18,
        maxSetPoint: 32,
      }),
      'uuid-switch:Pool Heater',
    )
  })

  it('sameContext compares displayName, bodyType, and set points', () => {
    const a = { displayName: 'Pool Heater', bodyType: 0, minSetPoint: 18, maxSetPoint: 32 }
    const b = { displayName: 'Pool Heater', bodyType: 0, minSetPoint: 18, maxSetPoint: 32 }
    const c = { displayName: 'Spa Heater', bodyType: 1, minSetPoint: 32, maxSetPoint: 40 }
    assert.strictEqual(ThermostatAccessory.sameContext(a, b), true)
    assert.strictEqual(ThermostatAccessory.sameContext(a, c), false)
  })

  it('makeAdaptor returns adaptor with all methods', () => {
    const adaptor = ThermostatAccessory.makeAdaptor()
    assert.strictEqual(typeof adaptor.generateUUID, 'function')
    assert.strictEqual(typeof adaptor.sameContext, 'function')
    assert.strictEqual(typeof adaptor.factory, 'function')
  })
})

describe('SetColorAccessory adaptor', () => {
  it('generateUUID uses setcolor: prefix and displayName', () => {
    const platform = mockPlatform()
    assert.strictEqual(
      SetColorAccessory.generateUUID(platform, { displayName: 'Light Colors', id: 1 }),
      'uuid-setcolor:Light Colors',
    )
  })

  it('sameContext compares displayName and id', () => {
    assert.strictEqual(
      SetColorAccessory.sameContext(
        { displayName: 'Light Colors', id: 1 },
        { displayName: 'Light Colors', id: 1 },
      ),
      true,
    )
    assert.strictEqual(
      SetColorAccessory.sameContext(
        { displayName: 'Light Colors', id: 1 },
        { displayName: 'Other', id: 1 },
      ),
      false,
    )
  })

  it('makeAdaptor returns adaptor with all methods', () => {
    const adaptor = SetColorAccessory.makeAdaptor()
    assert.strictEqual(typeof adaptor.generateUUID, 'function')
    assert.strictEqual(typeof adaptor.sameContext, 'function')
    assert.strictEqual(typeof adaptor.factory, 'function')
  })
})
