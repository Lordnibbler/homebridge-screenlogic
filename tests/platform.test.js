/**
 * Unit tests for ScreenLogicPlatform (temperature normalization, heat mode mapping, config).
 * Run after `npm run build`.
 */

const { describe, it } = require('node:test')
const assert = require('node:assert')
const { Controller } = require('../dist/controller.js')

// Get platform constructor by running plugin registration
let ScreenLogicPlatform
const api = {
  registerPlatform: (_pluginName, _platformName, platformConstructor) => {
    ScreenLogicPlatform = platformConstructor
  },
}
require('../dist/index.js')(api)

function createPlatform(opts = {}) {
  const log = {
    debug: () => {},
    info: () => {},
    warn: () => {},
    error: () => {},
  }
  const defaults = {
    port: 80,
    hidePoolTemperatureSensor: false,
    hideSpaTemperatureSensor: false,
    hideAirTemperatureSensor: false,
    hidePoolThermostat: false,
    hideSpaThermostat: false,
    statusPollingSeconds: 60,
    createLightColorSwitches: false,
    disabledLightColors: [],
  }
  const config = opts.config !== undefined ? { ...defaults, ...opts.config } : defaults
  const TargetHeatingCoolingState = { OFF: 0, HEAT: 1, COOL: 2, AUTO: 3 }
  const api = {
    hap: {
      Service: class {},
      Characteristic: { TargetHeatingCoolingState },
      Formats: { FLOAT: 3 },
      uuid: { generate: (s) => s },
    },
    on: () => {},
    platformAccessory: class {},
    registerPlatformAccessories: () => {},
    unregisterPlatformAccessories: () => {},
    updatePlatformAccessories: () => {},
  }
  const platform = new ScreenLogicPlatform(log, config, api)
  if (opts.poolConfig) {
    platform.poolConfig = opts.poolConfig
  }
  return platform
}

describe('ScreenLogicPlatform', () => {
  describe('normalizeTemperature', () => {
    it('returns value unchanged when pool is configured for Celsius', () => {
      const platform = createPlatform({
        poolConfig: { isCelsius: true, deviceId: 'x' },
      })
      assert.strictEqual(platform.normalizeTemperature(25), 25)
      assert.strictEqual(platform.normalizeTemperature(0), 0)
    })

    it('converts Fahrenheit to Celsius when pool is not Celsius', () => {
      const platform = createPlatform({
        poolConfig: { isCelsius: false, deviceId: 'x' },
      })
      // 32°F -> 0°C, 212°F -> 100°C
      assert.strictEqual(platform.normalizeTemperature(32), 0)
      assert.strictEqual(platform.normalizeTemperature(212), 100)
      assert.strictEqual(platform.normalizeTemperature(77), (77 - 32) / 1.8)
    })

    it('returns undefined behavior when poolConfig is missing (caller should set it)', () => {
      const platform = createPlatform()
      // Without poolConfig, poolConfig?.isCelsius is undefined (falsy), so treats as Fahrenheit
      assert.strictEqual(platform.normalizeTemperature(32), 0)
    })
  })

  describe('mapHeatModeToTargetHeatingCoolingState', () => {
    it('maps pool heat modes to HomeKit target states', () => {
      const platform = createPlatform({ poolConfig: { deviceId: 'x' } })
      const C = platform.Characteristic.TargetHeatingCoolingState
      assert.strictEqual(platform.mapHeatModeToTargetHeatingCoolingState(Controller.HEAT_MODE_OFF), C.OFF)
      assert.strictEqual(platform.mapHeatModeToTargetHeatingCoolingState(Controller.HEAT_MODE_HEAT_PUMP), C.HEAT)
      assert.strictEqual(platform.mapHeatModeToTargetHeatingCoolingState(Controller.HEAT_MODE_SOLAR_PREFERRED), C.AUTO)
      assert.strictEqual(platform.mapHeatModeToTargetHeatingCoolingState(Controller.HEAT_MODE_SOLAR), C.COOL)
      assert.strictEqual(platform.mapHeatModeToTargetHeatingCoolingState(99), C.OFF)
    })
  })

  describe('mapTargetHeatingCoolingStateToHeatMode', () => {
    it('maps HomeKit target states to pool heat modes', () => {
      const platform = createPlatform({ poolConfig: { deviceId: 'x' } })
      const C = platform.Characteristic.TargetHeatingCoolingState
      assert.strictEqual(platform.mapTargetHeatingCoolingStateToHeatMode(C.OFF), Controller.HEAT_MODE_OFF)
      assert.strictEqual(platform.mapTargetHeatingCoolingStateToHeatMode(C.HEAT), Controller.HEAT_MODE_HEAT_PUMP)
      assert.strictEqual(platform.mapTargetHeatingCoolingStateToHeatMode(C.AUTO), Controller.HEAT_MODE_SOLAR_PREFERRED)
      assert.strictEqual(platform.mapTargetHeatingCoolingStateToHeatMode(C.COOL), Controller.HEAT_MODE_SOLAR)
      assert.strictEqual(platform.mapTargetHeatingCoolingStateToHeatMode(99), Controller.HEAT_MODE_UNCHANGED)
    })
  })

  describe('accessoryInfo', () => {
    it('returns Pentair info when poolConfig is set', () => {
      const platform = createPlatform({
        poolConfig: {
          deviceId: 'AA-BB-CC',
          softwareVersion: '5.0.0',
        },
      })
      const info = platform.accessoryInfo()
      assert.strictEqual(info.manufacturer, 'Pentair')
      assert.strictEqual(info.model, '5.0.0')
      assert.strictEqual(info.serialNumber, 'AA-BB-CC')
    })

    it('returns unknown when poolConfig is not set', () => {
      const platform = createPlatform()
      const info = platform.accessoryInfo()
      assert.strictEqual(info.manufacturer, 'unknown')
      assert.strictEqual(info.model, 'unknown')
      assert.strictEqual(info.serialNumber, '')
    })
  })

  describe('generateUUID', () => {
    it('returns generated UUID when poolConfig is set', () => {
      const platform = createPlatform({
        poolConfig: { deviceId: 'DEV-123' },
      })
      platform.api = { hap: { uuid: { generate: (s) => 'uuid-' + s } } }
      assert.strictEqual(platform.generateUUID('salt'), 'uuid-DEV-123:salt')
    })

    it('returns empty string when poolConfig is undefined', () => {
      const platform = createPlatform()
      assert.strictEqual(platform.generateUUID('salt'), '')
    })
  })

  describe('config defaults', () => {
    it('applies default port and booleans when not provided', () => {
      const platform = createPlatform({
        config: { ip_address: '192.168.1.1' },
      })
      assert.strictEqual(platform.config.port, 80)
      assert.strictEqual(platform.config.hidePoolTemperatureSensor, false)
      assert.strictEqual(platform.config.statusPollingSeconds, 60)
      assert.strictEqual(platform.config.createLightColorSwitches, false)
      assert.deepStrictEqual(platform.config.disabledLightColors, [])
    })
  })
})
