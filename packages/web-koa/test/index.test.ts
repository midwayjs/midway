import { closeApp, creatApp, createHttpRequest, createRealHttpRequest } from './utils';
import { IMidwayKoaApplication, Framework } from '../src';
import { Controller, Get, makeHttpRequest, sleep } from '@midwayjs/core';
import { createLightApp } from '@midwayjs/mock';

describe('/test/feature.test.ts', () => {

  describe('test new features', () => {
    let app: IMidwayKoaApplication;
    beforeAll(async () => {
      app = await creatApp('base-app');
    });

    afterAll(async () => {
      await closeApp(app);
    });

    it('test setHeader decorator', async () => {
      const result = await createHttpRequest(app)
        .get('/set_header')
        .query({ name: 'harry' });
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('bbb');
      expect(result.headers['bbb']).toEqual('aaa');
      expect(result.headers['ccc']).toEqual('ddd');
    });

    it('should test get header with upper case', async () => {
      const result = await createHttpRequest(app).get('/header-upper').set('x-abc', '321');
      expect(result.status).toBe(200);
      expect(result.text).toBe('321');
    });

    it('test get method with return value', async () => {
      const result = await createHttpRequest(app).get('/').query({ name: 'harry', age: 18 });
      expect(result.status).toBe(201);
      expect(result.text).toBe('hello world,harry18');
    });

    it('test get method with redirect', async () => {
      const result = await createHttpRequest(app).get('/login');
      expect(result.status).toBe(302);
    });

    it('test get status 204', async () => {
      const result = await createHttpRequest(app).get('/204');
      expect(result.status).toBe(204);
    });

    it('test get data with ctx.body', async () => {
      const result = await createHttpRequest(app).get('/ctx-body');
      expect(result.text).toEqual('ctx-body');
    });

    it('test post json data', async () => {
      const result = await createHttpRequest(app).post('/').send({
        bbbb: 222,
      });
      expect(result.status).toBe(200);
      expect(result.text).toBe('222');
    });

    describe('test 500', function () {
      it('test status 500', async () => {
        const result = await createHttpRequest(app).get('/case/500');
        expect(result.status).toBe(500);
      });

      it('test status 500_1', async () => {
        const result = await createHttpRequest(app).get('/case/500');
        expect(result.status).toBe(500);
      });

    });

    describe('test 204', function () {
      it('test status 204', async () => {
        const result = await createHttpRequest(app).get('/case/204');
        expect(result.status).toBe(204);
      });

      it('test status 204_1', async () => {
        const result = await createHttpRequest(app).get('/case/204_1');
        expect(result.status).toBe(204);
      });

      it('test status 204_2', async () => {
        const result = await createHttpRequest(app).get('/case/204_2');
        expect(result.status).toBe(204);
      });
    });

    describe('test aspect in controller', () => {
      it('should catch error in aspect', async () => {
        const result = await createHttpRequest(app).get('/user/catchThrow');
        expect(result.status).toBe(500);
      });

      it('should catch error in aspect with validate', async () => {
        const result = await createHttpRequest(app).post('/user/catchThrowWithValidate');
        expect(result.status).toBe(500);
      });
    });

    describe('test param decorator', () => {
      it('should test query', async () => {
        const result = await createHttpRequest(app).get('/param/param_query').query('name=harry');
        expect(result.text).toBe('harry');
      });

      it('should test query all', async () => {
        const result = await createHttpRequest(app).get('/param/param_query_all').query({
          name: 'harry',
          other: 1,
        });
        expect(result.body).toStrictEqual({
          name: 'harry',
          other: '1',
        });
      });

      it('should test queries', async () => {
        const result = await createHttpRequest(app).get('/param/param_query').query('name=harry');
        expect(result.text).toBe('harry');
      });

      it('should test queries all', async () => {
        const result = await createHttpRequest(app).get('/param/param_queries_all').query({
          name: 'harry',
          other: 1
        });
        expect(result.body).toStrictEqual({
          name: 'harry',
          other: '1',
        });
      });

      it('should test body', async () => {
        const result = await createHttpRequest(app).post('/param/param_body').send({
          name: 'harry'
        });
        expect(result.text).toBe('harry');
      });

      it('should test body all', async () => {
        const result = await createHttpRequest(app).post('/param/param_body_all').send({
          name: 'harry',
          other: 1
        });
        expect(result.body).toStrictEqual({
          name: 'harry',
          other: 1
        });
      });

      it('should test param', async () => {
        const result = await createHttpRequest(app).get('/param/param/harry');
        expect(result.text).toBe('harry');
      });

      it('should test headers', async () => {
        const result = await createHttpRequest(app).get('/param/headers').set({
          name: 'harry'
        });
        expect(result.text).toBe('harry');
      });

      it('should test session', async () => {
        const sessionResult = await createHttpRequest(app).get('/param/set_session');
        const cookie = sessionResult.headers['set-cookie'];
        const result = await createHttpRequest(app).get('/param/session')
          .set({
            name: 'harry'
          })
          .set('Cookie', cookie);
        expect(result.text).toBe('harry');
      });

      it('should test request path', async () => {
        const result = await createHttpRequest(app).get('/param/request_path');
        expect(result.text).toBe('/param/request_path');
      });

      it('should test request ip', async () => {
        const result = await createHttpRequest(app).get('/param/request_ip');
        expect(result.text).toBe('::ffff:127.0.0.1');
      });

    });
  });

  describe('test function router', function () {
    let app: IMidwayKoaApplication;
    beforeAll(async () => {
      app = await creatApp('base-app-func-router');
    });

    afterAll(async () => {
      await closeApp(app);
    });

    it('test root path', async () => {
      const result = await createHttpRequest(app)
        .get('/')
        .query({ name: 'harry' });
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('bbb');
    });

    it('should not return function router', async () => {
      const result = await createHttpRequest(app)
        .get('/other')
        .query({ name: 'harry' });
      expect(result.status).toEqual(404);
    });
  });

  describe('test wildcard router', function () {
    let app: IMidwayKoaApplication;
    beforeAll(async () => {
      app = await creatApp('base-app-wildcard');
    });

    afterAll(async () => {
      await closeApp(app);
    });

    it('test root path 1', async () => {
      const result = await createHttpRequest(app)
        .get('/');
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('hello world');
    });

    it('test root path 2', async () => {
      const result = await createHttpRequest(app)
        .get('/123');
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('hello world');
    });

    it('test root path 3', async () => {
      const result = await createHttpRequest(app)
        .get('/abc/');
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('hello worldabc');
    });

    it('test root path 4', async () => {
      const result = await createHttpRequest(app)
        .get('/abc/123');
      expect(result.status).toEqual(200);
      expect(result.text).toEqual('hello worldabc');
    });
  });

  it('should test global prefix', async () => {
    const app = await creatApp('base-app-global-prefix');
    let result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('ok');

    result = await createHttpRequest(app)
      .get('/api/222');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('ok');
    await closeApp(app);
  });

  it('should test router middleware with class', async () => {
    const app = await creatApp('base-app-router-middleware');
    let result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('123');
    await closeApp(app);
  });

  it('should test default onerror set status', async () => {
    const app = await creatApp('base-app-default-onerror');
    const result1 = await createHttpRequest(app)
      .get('/');
    expect(result1.status).toEqual(400);

    const result = await createHttpRequest(app)
      .get('/')
      .set('Accept', 'application/json');
    expect(result.body.code).toEqual('400');
    expect(result.body.message).toEqual('my error');
    await closeApp(app);
  });

  it('should test global filter', async () => {
    const app = await creatApp('base-app-error-filter');
    const result = await createHttpRequest(app)
      .get('/11');
    expect(result.status).toEqual(200);
    expect(result.body).toEqual({
      'message': '/11 Not Found',
      'status': 404
    });

    const result1 = await createHttpRequest(app)
      .get('/');
    expect(result1.status).toEqual(200);
    expect(result1.body).toEqual({
      message: 'my error',
      status: 500
    });
    await closeApp(app);
  });

  it('should test not found will got 404', async () => {
    const app = await creatApp('base-app-404');
    const result = await createHttpRequest(app)
      .get('/error');
    expect(result.status).toEqual(404);
    await closeApp(app);
  });

  it('should test set favicon undefined', async () => {
    const app = await creatApp('base-app-favicon-undefined');
    const result = await createHttpRequest(app)
      .get('/favicon.ico');
    expect(result.status).toEqual(200);
    await closeApp(app);
  });

  it('should test set favicon string', async () => {
    const app = await creatApp('base-app-favicon-string');
    const result = await createHttpRequest(app)
      .get('/favicon.ico');
    expect(result.status).toEqual(302);
    await closeApp(app);
  });

  it('should test set favicon buffer', async () => {
    const app = await creatApp('base-app-favicon-buffer');
    const result = await createHttpRequest(app)
      .get('/favicon.ico');
    expect(result.status).toEqual(200);
    await closeApp(app);
  });

  it('should test just exists middleware router and not throw error', async () => {
    const app = await creatApp('base-app-middleware-router');
    const result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('abc');
    await closeApp(app);
  });

  it('should test throw error got right type when set json type', async () => {
    const app = await creatApp('base-app-json-error');
    let result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(400);
    expect(result.body).toEqual({
      'code': '400',
      'message': 'my error'
    });

    result = await createHttpRequest(app)
      .get('/bbb.json');
    expect(result.status).toEqual(400);
    expect(result.body).toEqual({
      'code': '400',
      'message': 'my error'
    });

    result = await createHttpRequest(app)
      .get('/accept_json')
      .set('Accept', 'text/*, application/json');
    expect(result.status).toEqual(400);
    expect(result.body).toEqual({
      'code': '400',
      'message': 'my error'
    });

    await closeApp(app);
  });

  it('should test middleware return value and body not empty', async () => {
    const app = await creatApp('base-app-middleware-return-body');
    const result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('{"code":0,"msg":"ok","data":null}');

    const result1 = await createHttpRequest(app)
      .get('/undefined');
    expect(result1.status).toEqual(200);
    expect(result1.text).toEqual('{"code":0,"msg":"ok"}');

    const result2 = await createHttpRequest(app)
      .get('/null');
    expect(result2.status).toEqual(200);
    expect(result2.text).toEqual('{"code":0,"msg":"ok","data":null}');
    await closeApp(app);
  });

  it('should test add dynamic router', async () => {
    const app = await creatApp('base-app-dynamic-router');
    const result = await createHttpRequest(app)
      .get('/api/user');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('hello world123');
    await closeApp(app);
  });

  it('should test query parser', async () => {
    const app = await creatApp('base-app-query-parser');
    let result = await createHttpRequest(app)
      .get('/query_array')
      .query({
        appId: '31062',
        flowId: '1330',
        mixFlowInstIds: ['108015365', '108015366'],
        flowInstIds: ['103137222', '103137223']
      });
    expect(result.status).toEqual(200);
    expect(result.text).toEqual(JSON.stringify({"appId":"31062","flowId":"1330","mixFlowInstIds":["108015365","108015366"],"flowInstIds":["103137222","103137223"]}));

    result = await createHttpRequest(app)
      .get('/query_array_duplicate?appId=123&appId=456');

    expect(result.status).toEqual(200);
    expect(result.text).toEqual(JSON.stringify({"appId":["123","456"]}));
    await closeApp(app);
  });

  it('should test locals proxy state', async () => {
    const app = await creatApp('base-app-state-locals');
    let result = await createHttpRequest(app)
      .get('/');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('{"locals":{"b":2,"a":1},"state":{"b":2,"a":1}}');

    await closeApp(app);
  });

  it('should test set server timeout', async () => {
    const app = await creatApp('base-app-server-timeout') as any;
    const server = app.getFramework().getServer();
    await server.listen(0);

    let err;
    try {
      await makeHttpRequest('http://localhost:' + server.address().port + '/timeout', {
        method: 'GET',
        dataType: 'text',
      });
    } catch (e) {
      err = e;
    }

    expect(err.message).toMatch(/socket hang up/);
    await server.close();
    await closeApp(app);
  });

  it('should test http forward', async () => {
    const app = await creatApp('base-app-forward');
    let result = await createHttpRequest(app)
      .get('/exists');
    expect(result.status).toEqual(200);
    expect(result.text).toEqual('exists');

    result = await createHttpRequest(app)
      .get('/not-exists');

    expect(result.status).toEqual(404);

    result = await createHttpRequest(app)
      .get('/forward-function');

    expect(result.status).toEqual(200);
    expect(result.text).toEqual('hello world');

    await closeApp(app);
  });

  it('should test get random port', async () => {
    const app = await createLightApp('', {
      imports: [
        require('../src'),
      ],
      globalConfig: {
        keys: '123',
        koa: {
          port: 0,
        }
      }
    });

    const port = (app.getFramework() as unknown as Framework).getPort();
    expect(port).not.toBe('0');

    await closeApp(app);
  });

  describe('test query parser', () => {
    @Controller()
    class HomeController {
      @Get('/query')
      async query(ctx) {
        return ctx.query;
      }

      @Get('/set_query')
      async setQuery(ctx) {
        ctx.query = { a: 1 };
        return ctx.query;
      }
    }
    it('should test parse with querystring', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123'
        }
      });

      let result = await createHttpRequest(app)
        .get('/query?a=1&b=2&a=3&c[0]=1&c[1]=2');

      expect(result.text).toEqual(JSON.stringify({'a': ['1', '3'], 'b': '2', 'c[0]': '1', 'c[1]': '2'}));

      await closeApp(app);
    });

    it('should test parse with parseQueryMode extended', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            queryParseMode: 'extended'
          }
        }
      });

      let result = await createHttpRequest(app)
        .get('/query?a=1&b=2&a=3&c[0]=1&c[1]=2');

      expect(result.text).toEqual(JSON.stringify({'a': ['1', '3'], 'b': '2', 'c': ['1', '2']}));

      await closeApp(app);
    });

    it('should test parse with parseQueryMode strict', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            queryParseMode: 'strict'
          }
        }
      });

      let result = await createHttpRequest(app)
        .get('/query?a=1&b=2&a=3&c[0]=1&c[1]=2');

      expect(result.text).toEqual(JSON.stringify({'a': ['1', '3'], 'b': ['2'], 'c': ['1', '2']}));

      await closeApp(app);
    });

    it('should test parse with parseQueryMode first', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            queryParseMode: 'first'
          }
        }
      });

      let result = await createHttpRequest(app)
        .get('/query?a=1&b=2&a=3&c[0]=1&c[1]=2');

      expect(result.text).toEqual(JSON.stringify({'a': '1', 'b': '2', 'c': '1'}));

      await closeApp(app);
    });

    it('should test queryParseOptions', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            queryParseMode: 'first',
            queryParseOptions: {
              parameterLimit: 3,
              arrayLimit: 1,
            }
          }
        }
      });

      let result = await createHttpRequest(app)
        .get('/query?a=1&b=2&a=3&c[0]=1&c[1]=2');

      expect(result.text).toEqual(JSON.stringify({'a': '1', 'b': '2'}));

      await closeApp(app);
    });

    it('should test request.query writeable', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            queryParseMode: 'first',
            queryParseOptions: {
              parameterLimit: 3,
              arrayLimit: 1,
            }
          }
        }
      });

      let result = await createHttpRequest(app)
        .get('/set_query');

      expect(result.text).toEqual(JSON.stringify({'a': 1}));
      await closeApp(app);
    });
  });

  describe('test http listen options', () => {
    @Controller()
    class HomeController {
      @Get('/')
      async query() {
        return 'hello world'
      }
    }

    it('should test default port', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            port: 0, // 使用随机端口
          }
        }
      });
      await sleep();

      // 验证端口配置
      const framework = app.getFramework() as unknown as Framework;
      const port = framework.getPort();
      expect(port).toBeDefined();
      expect(port).not.toBe('0');

      // 使用真正的 HTTP 请求测试
      const result = await createRealHttpRequest(app as unknown as IMidwayKoaApplication, '/');
      expect(result.status).toBe(200);

      await closeApp(app);
    });

    it('should test listenOptions configuration', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            listenOptions: {
              port: 0, // 使用随机端口
              host: '127.0.0.1'
            }
          }
        }
      });

      // 等待服务器真正启动
      await sleep();

      // 验证端口配置
      const framework = app.getFramework() as unknown as Framework;
      const port = framework.getPort();
      expect(port).toBeDefined();
      expect(port).not.toBe('0');

      // 使用真正的 HTTP 请求测试
      const result = await createRealHttpRequest(app as unknown as IMidwayKoaApplication, '/');
      expect(result.status).toBe(200);

      await closeApp(app);
    });

    it('should test listenOptions with port priority', async () => {
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            port: 3000,
            hostname: 'localhost',
            listenOptions: {
              port: 0, // listenOptions.port 应该优先于 port
              host: '127.0.0.1', // listenOptions.host 应该优先于 hostname
              backlog: 200,
            }
          }
        }
      });

      await sleep();

      // 验证端口配置 - listenOptions.port 应该优先于 port
      const framework = app.getFramework() as unknown as Framework;
      const port = framework.getPort();
      expect(port).toBeDefined();
      expect(port).not.toBe('3000'); // 应该使用 listenOptions.port (0) 而不是 port (3000)

      // 使用真正的 HTTP 请求测试
      const result = await createRealHttpRequest(app as unknown as IMidwayKoaApplication, '/');
      expect(result.status).toBe(200);

      await closeApp(app);
    });

    it('should test app methods existence', async () => {
      @Controller()
      class HomeController {
        @Get('/')
        async query() {
          return 'hello world'
        }
      }
      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          koa: {
            port: null, // 不监听端口
          }
        }
      }) as IMidwayKoaApplication;

      await sleep();

      // 验证 app 实例上的方法是否存在
      expect(typeof app.generateController).toBe('function');
      expect(typeof app.getPort).toBe('function');

      await closeApp(app);
    });
  });

  describe('test context logger format', () => {
    const stripAnsi = (text: string) => text.replace(/\u001B\[[0-9;]*m/g, '');

    /**
     * Capture stdout while the real @midwayjs/logger ConsoleTransport writes.
     * createLightApp from @midwayjs/mock injects the `loggers` factory, so
     * `createContextLogger` applies `contextFormat` instead of Core's fallback.
     */
    const captureStdout = async (fn: () => Promise<void>) => {
      const chunks: string[] = [];
      const originalWrite = process.stdout.write;
      process.stdout.write = ((chunk: any, encoding?: any, cb?: any) => {
        chunks.push(
          Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
        );
        return originalWrite.call(process.stdout, chunk, encoding, cb);
      }) as typeof process.stdout.write;
      try {
        await fn();
      } finally {
        process.stdout.write = originalWrite;
      }
      return stripAnsi(chunks.join(''));
    };

    it('should output default HTTP context format for ctx.logger', async () => {
      @Controller()
      class HomeController {
        @Get('/log')
        async log(ctx) {
          ctx.logger.info('hello context logger');
          return {
            hasGetContext: typeof ctx.logger.getContext === 'function',
            sameAsAppLogger: ctx.logger === ctx.app.getLogger('appLogger'),
          };
        }
      }

      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
        }
      });

      let result;
      const output = await captureStdout(async () => {
        result = await createHttpRequest(app)
          .get('/log')
          .query({ foo: 'bar' });
      });

      expect(result.status).toBe(200);
      expect(result.body.hasGetContext).toBe(true);
      expect(result.body.sameAsAppLogger).toBe(false);
      expect(output).toMatch(
        /\[(?:[^/]+)\/(?:[^/]+)\/(?:[^/]+)\/\d+ms GET \/log\?foo=bar\] hello context logger/
      );

      await closeApp(app);
    });

    it('should allow custom midwayLogger.clients.appLogger.contextFormat', async () => {
      @Controller()
      class HomeController {
        @Get('/log')
        async log(ctx) {
          ctx.logger.info('hello custom format');
          return 'ok';
        }
      }

      const app = await createLightApp('', {
        imports: [
          require('../src'),
        ],
        preloadModules: [
          HomeController
        ],
        globalConfig: {
          keys: '123',
          midwayLogger: {
            default: {
              disableFile: true,
              disableError: true,
            },
            clients: {
              appLogger: {
                contextFormat: info => {
                  return `CUSTOM_CTX_FORMAT ${info.message}`;
                },
              },
            },
          },
        }
      });

      const output = await captureStdout(async () => {
        const result = await createHttpRequest(app).get('/log');
        expect(result.status).toBe(200);
        expect(result.text).toBe('ok');
      });

      expect(output).toContain('CUSTOM_CTX_FORMAT hello custom format');
      expect(output).not.toMatch(/\d+ms GET \/log/);

      await closeApp(app);
    });
  });
});
