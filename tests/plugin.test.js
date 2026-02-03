/**
 * Smoke tests for Homebridge API compatibility (v1 and v2).
 * Confirms the plugin registers correctly and the platform can be constructed
 * with a minimal mock API. Run after `npm run build`.
 */

const { describe, it } = require('node:test')
const assert = require('node:assert')

const PLUGIN_NAME = 'homebridge-screenlogic'
const PLATFORM_NAME = 'ScreenLogic'

describe('Homebridge plugin', () => {
  it('registers platform with correct name and plugin name', () => {
    const registerPlatform = (pluginName, platformName, platformConstructor) => {
      assert.strictEqual(pluginName, PLUGIN_NAME, 'plugin name')
      assert.strictEqual(platformName, PLATFORM_NAME, 'platform name')
      assert.strictEqual(typeof platformConstructor, 'function', 'platform is a constructor')
    }
    const api = { registerPlatform }
    const plugin = require('../dist/index.js')
    plugin(api)
  })

  it('platform constructor accepts v2-style API (hap.Service, hap.Characteristic, api.on)', () => {
    const registerPlatform = (_pluginName, _platformName, PlatformConstructor) => {
      const log = {
        debug: () => {},
        info: () => {},
        warn: () => {},
        error: () => {},
      }
      const config = {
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
      const api = {
        hap: {
          Service: class {},
          Characteristic: class {},
          Formats: { FLOAT: 3 },
          uuid: { generate: (s) => s },
        },
        on: () => {},
        platformAccessory: class {},
        registerPlatformAccessories: () => {},
        unregisterPlatformAccessories: () => {},
        updatePlatformAccessories: () => {},
      }
      assert.doesNotThrow(() => {
        new PlatformConstructor(log, config, api)
      }, 'platform constructor should not throw with v2-style API')
    }
    const api = { registerPlatform }
    const plugin = require('../dist/index.js')
    plugin(api)
  })
})
