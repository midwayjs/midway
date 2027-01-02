import { MidwayI18nService } from '../src';
import { createLightApp, close, createHttpRequest, createLegacyApp } from '@midwayjs/mock';
import { join } from 'path';
import { formatWithArray, formatWithObject } from '../src/utils';
import * as i18n from '../src';

describe('test/index.test.ts', () => {
  it('i18n service', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              'hello': 'hello world'
            },
            'zh_CN': {
              'hello': '你好，美丽的世界'
            }
          },
          fallbacks: {
            'zh_*': 'zh_CN'
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    expect(i18nService.getDefaultLocale()).toEqual('en-us');

    expect(i18nService.translate('hello')).toEqual('hello world');
    expect(i18nService.translate('hello', {
      locale: 'zh_CN'
    })).toEqual('你好，美丽的世界');

    i18nService.addLocale('zh_TW', {
      hello: '你好，美麗的世界'
    });

    expect(i18nService.translate('hello', {
      locale: 'zh_TW'
    })).toEqual('你好，美麗的世界');

    expect(Object.fromEntries(i18nService.getLocaleMapping('zh_CN'))).toEqual({
      "hello": "你好，美丽的世界"
    });

    expect(i18nService.getAvailableLocale('zh_CN')).toEqual('zh-cn');
    expect(i18nService.getAvailableLocale('fr_FR')).toEqual('en-us');
    expect(i18nService.getAvailableLocale('zh_YY')).toEqual('zh-cn');

    // return cache
    expect(i18nService.getAvailableLocale('zh_CN')).toEqual('zh-cn');
    expect(i18nService.getAvailableLocale('fr_FR')).toEqual('en-us');
    expect(i18nService.getAvailableLocale('zh_YY')).toEqual('zh-cn');

    await close(app);
  });

  it('i18n service multi-level', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              "user": {
                "HELLO_MESSAGE": "Hello {username}",
                "USER_ADDED_PRODUCT": "{0} added {1} to cart",
              }
            }
          },
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);
    expect(i18nService.translate('HELLO_MESSAGE',{
      args: {
        username: 'world',
      },
      group: 'user'
    })).toEqual('Hello world');

    expect(i18nService.translate('USER_ADDED_PRODUCT',{
      group: 'user',
      args: ['a', 'b']
    })).toEqual('a added b to cart');

    await close(app);
  });

  it('should test missingKeyHandler with default behavior', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              'hello': 'hello world'
            }
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    // Test existing key
    expect(i18nService.translate('hello')).toEqual('hello world');

    // Test missing key with default missingKeyHandler (should return the key itself)
    expect(i18nService.translate('nonexistent_key')).toEqual('nonexistent_key');

    await close(app);
  });

  it('should test custom missingKeyHandler', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              'hello': 'hello world'
            }
          },
          missingKeyHandler: (message, options) => {
            return `[Missing: ${message}${options?.locale ? ` (${options.locale})` : ''}]`;
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    // Test existing key
    expect(i18nService.translate('hello')).toEqual('hello world');

    // Test missing key with custom missingKeyHandler
    expect(i18nService.translate('nonexistent_key')).toEqual('[Missing: nonexistent_key]');
    expect(i18nService.translate('nonexistent_key', { locale: 'zh_CN' })).toEqual('[Missing: nonexistent_key (zh_CN)]');

    await close(app);
  });

  it('should test missingKeyHandler with groups', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              'user': {
                'hello': 'Hello user'
              }
            }
          },
          missingKeyHandler: (message, options) => {
            const group = options?.group || 'default';
            return `[${group}.${message}]`;
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    // Test existing key in group
    expect(i18nService.translate('hello', { group: 'user' })).toEqual('Hello user');

    // Test missing key in group
    expect(i18nService.translate('goodbye', { group: 'user' })).toEqual('[user.goodbye]');
    expect(i18nService.translate('goodbye')).toEqual('[default.goodbye]');

    await close(app);
  });

  it('should test fallbacks', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          fallbackLanguage: 'en_US',
          localeTable: {
            en_US: {
              "HELLO_MESSAGE": "Hello {username}",
            },
            zh_CN: {
              "HELLO_MESSAGE": "你好 {username}",
            }
          },
          fallbacks: {
            'en_*': 'zh_CN'
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);
    expect(i18nService.translate('HELLO_MESSAGE',{
      locale: 'en_US',
      args: {
        username: 'world'
      },
    })).toEqual('Hello world');

    expect(i18nService.translate('HELLO_MESSAGE',{
      locale: 'en_AU',
      args: {
        username: 'world'
      },
    })).toEqual('你好 world');

    expect(i18nService.translate('HELLO_MESSAGE',{
      locale: 'fr_FR',
      args: {
        username: 'world'
      },
    })).toEqual('Hello world');

    await close(app);
  });

  it('should test fallback to default lang', async () => {
    const app = await createLightApp(join(__dirname, './fixtures/base-app'), {
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            en_US: {
              "user": {
                "HELLO_MESSAGE": "Hello {username}",
                "USER_ADDED_PRODUCT": "{0} added {1} to cart",
              }
            },
            zh_CN: {}
          },
        }
      }
    });
    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);
    expect(i18nService.translate('HELLO_MESSAGE',{
      locale: 'zh_CN',
      args: {
        username: 'world'
      },
      group: 'user'
    })).toEqual('Hello world');

    expect(i18nService.getAvailableLocale('zh_CN')).toEqual('en-us');

    // cache
    expect(i18nService.getAvailableLocale('zh_CN')).toEqual('en-us');

    await close(app);
  });

  it('should test create app', async () => {
    const app = await createLightApp(join(
      __dirname,
      './fixtures/base-app-i18n'
    ));
    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    expect(i18nService.translate('HELLO_MESSAGE',{
      args: {
        username: 'world'
      },
      group: 'base'
    })).toEqual('Hello world');
    expect(i18nService.translate('HELLO_MESSAGE',{
      locale: 'zh_CN',
      args: {
        username: '世界'
      },
      group: 'base'
    })).toEqual('你好 世界');

    await close(app);
  });

  it('should message format', function () {
    expect(formatWithArray('hello world, {0} {1}', ['harry', 'chen'])).toEqual('hello world, harry chen');
    expect(formatWithArray('hello world, {0} {1}', ['harry'])).toEqual('hello world, harry {1}');

    expect(formatWithObject('hello world, {name1} {name2}', {
      name1: 'harry'
    })).toEqual('hello world, harry {name2}');

    // falsy values are still provided values and must be substituted
    expect(formatWithObject('you have {count} messages', {
      count: 0
    })).toEqual('you have 0 messages');
    expect(formatWithObject('hello {name}!', {
      name: ''
    })).toEqual('hello !');
    expect(formatWithObject('enabled: {flag}', {
      flag: false
    })).toEqual('enabled: false');
    expect(formatWithObject('hello {name}', {
      name: null
    })).toEqual('hello {name}');
  });

  describe('i18n in koa', function () {
    it('should test with request by query', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-query-locale'
      ));

      const result = await createHttpRequest(app).get('/').query({
        locale: 'zh_CN',
        username: '世界',
      });

      expect(result.text).toEqual('你好 世界');

      await close(app);
    });

    it('should test with request by header', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-header-locale'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('你好 世界');
      await close(app);
    });

    it('should test with request by cookie', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-cookie-locale'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('你好 世界');
      expect(result.headers['set-cookie'][0]).toMatch(/zh-cn/);

      const result1 = await createHttpRequest(app).get('/')
        .set({
          'cookie': result.headers['set-cookie'][0]
        })
        .query({
          username: '世界',
        });

      expect(result1.text).toEqual('你好 世界');
      expect(result1.headers['set-cookie'][0]).toMatch(/zh-cn/);
      await close(app);
    });

    it('should test with request by cookie and manual', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-cookie-locale-manual'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('Hello 世界');
      expect(result.headers['set-cookie']).toBeUndefined();
      await close(app);
    });

    it('should test close resolver', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-close-resolver'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('Hello 世界');
      expect(result.headers['set-cookie']).toBeUndefined();
      await close(app);
    });

    it('should test with request ctx.locals', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-koa-ctx-locals'
      ));

      const result = await createHttpRequest(app).get('/').query({
        locale: 'zh_CN',
        username: '世界',
      });

      expect(result.text).toEqual('你好 世界');

      await close(app);
    });
  });

  describe('i18n in express', function () {
    it('should test with request by query', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-query-locale'
      ));

      const result = await createHttpRequest(app).get('/').query({
        locale: 'zh_CN',
        username: '世界',
      });

      expect(result.text).toEqual('你好 世界');

      await close(app);
    });

    it('should test with request by header', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-header-locale'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('你好 世界');
      await close(app);
    });

    it('should test with request by cookie', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-cookie-locale'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('你好 世界');
      expect(result.headers['set-cookie'][0]).toMatch(/zh-cn/);

      const result1 = await createHttpRequest(app).get('/')
        .set({
          'cookie': result.headers['set-cookie'][0]
        })
        .query({
          username: '世界',
        });

      expect(result1.text).toEqual('你好 世界');
      expect(result1.headers['set-cookie'][0]).toMatch(/zh-cn/);
      await close(app);
    });

    it('should test close resolver', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-close-resolver'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('Hello 世界');
      expect(result.headers['set-cookie']).toBeUndefined();
      await close(app);
    });

    it('should test with request by cookie and manual', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-cookie-locale-manual'
      ));

      const result = await createHttpRequest(app).get('/')
        .set('Accept-Language', 'zh-CN,zh;q=0.5')
        .query({
          username: '世界',
        });

      expect(result.text).toEqual('Hello 世界');
      expect(result.headers['set-cookie']).toBeUndefined();
      await close(app);
    });

    it('should test with request req.locals', async () => {
      const app = await createLegacyApp(join(
        __dirname,
        './fixtures/base-app-express-req-locals'
      ));

      const result = await createHttpRequest(app).get('/').query({
        locale: 'zh_CN',
        username: '世界',
      });

      expect(result.text).toEqual('你好 世界');

      await close(app);
    });
  });

  it('should test group name', async () => {
    const app = await createLightApp({
      imports: [i18n],
      globalConfig: {
        i18n: {
          defaultLocale: 'en_US',
          localeTable: {
            'zh_CN': {
              'box_cate': {
                'hello': '你好，美丽的世界'
              }
            },
            'en-us': {
              'box_cate': {
                'hello': 'hello world'
              }
            }
          },
          fallbacks: {
            'zh_*': 'zh_CN'
          }
        }
      }
    });

    const i18nService = await app.getApplicationContext().getAsync(MidwayI18nService);

    expect(i18nService.getDefaultLocale()).toEqual('en-us');

    expect(i18nService.translate('hello', {
      group: 'box_cate'
    })).toEqual('hello world');
    expect(i18nService.translate('hello', {
      locale: 'zh_CN',
      group: 'box_cate'
    })).toEqual('你好，美丽的世界');

    await close(app);
  });
});
