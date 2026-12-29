import { createApp, close } from '@midwayjs/mock';
import * as mcp from '../src';
import {
  CallToolResult,
  GetPromptResult,
  ReadResourceResult,
} from '@modelcontextprotocol/sdk/types.js';
import * as express from '@midwayjs/express';
import { SSEMCPClientManager } from './sse-client-utils';
import {
  DefaultConsoleLoggerFactory,
  Guard,
  IGuard,
  MetadataManager,
  UseGuard,
} from '@midwayjs/core';
import { JwtService } from '@midwayjs/jwt';

const ROLE_META_KEY = 'mcp:test:role';

function Role(roleName: string | string[]): MethodDecorator {
  return (target, propertyKey) => {
    MetadataManager.defineMetadata(
      ROLE_META_KEY,
      [].concat(roleName as any),
      target,
      propertyKey as string
    );
  };
}

function isGuardRejected(resultOrError: any): boolean {
  if (!resultOrError) {
    return false;
  }
  if (resultOrError.isError) {
    return true;
  }
  const text = [
    resultOrError.message,
    resultOrError.content?.[0]?.text,
    resultOrError.data?.message,
  ]
    .filter(Boolean)
    .join(' ');
  return /forbidden/i.test(text);
}

async function expectRejected(fn: () => Promise<any>, label: string) {
  try {
    const result = await fn();
    if (isGuardRejected(result)) {
      return;
    }
    throw new Error(
      `${label} should be rejected by guard, got: ${JSON.stringify(result)}`
    );
  } catch (err: any) {
    if (err.message?.includes('should be rejected by guard')) {
      throw err;
    }
    if (!isGuardRejected(err) && !err.message) {
      throw err;
    }
  }
}

function mcpConfig(name: string) {
  return {
    serverInfo: {
      name,
      version: '1.0.0',
    },
    transportType: 'stream-http' as const,
  };
}

describe('/test/guard.test.ts', () => {
  it('should allow and reject Tool/Prompt/Resource via global app.useGuard', async () => {
    const clientManager = new SSEMCPClientManager();
    let app: any;

    @Guard()
    class GlobalNameGuard implements IGuard<mcp.Context> {
      static calls: Array<{ methodName: string; clz: string }> = [];

      async canActivate(
        ctx: mcp.Context,
        supplierClz: new (...args) => any,
        methodName: string
      ): Promise<boolean> {
        GlobalNameGuard.calls.push({
          methodName,
          clz: supplierClz.name,
        });
        return !supplierClz.name.includes('Denied');
      }
    }

    @mcp.Tool('guardGlobalAllowedTool', {
      description: 'globally allowed tool',
    })
    class GuardGlobalAllowedTool implements mcp.IMcpTool {
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'tool-allowed' }] };
      }
    }

    @mcp.Tool('guardGlobalDeniedTool', {
      description: 'globally denied tool',
    })
    class GuardGlobalDeniedTool implements mcp.IMcpTool {
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'tool-denied' }] };
      }
    }

    @mcp.Prompt('guardGlobalAllowedPrompt', {
      description: 'globally allowed prompt',
    })
    class GuardGlobalAllowedPrompt implements mcp.IMcpPrompt {
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'prompt-allowed' },
            },
          ],
        };
      }
    }

    @mcp.Prompt('guardGlobalDeniedPrompt', {
      description: 'globally denied prompt',
    })
    class GuardGlobalDeniedPrompt implements mcp.IMcpPrompt {
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'prompt-denied' },
            },
          ],
        };
      }
    }

    @mcp.Resource('guardGlobalAllowedResource', {
      uri: 'guard://global-allowed',
      description: 'globally allowed resource',
    })
    class GuardGlobalAllowedResource implements mcp.IMcpResource {
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://global-allowed',
              mimeType: 'text/plain',
              text: 'resource-allowed',
            },
          ],
        };
      }
    }

    @mcp.Resource('guardGlobalDeniedResource', {
      uri: 'guard://global-denied',
      description: 'globally denied resource',
    })
    class GuardGlobalDeniedResource implements mcp.IMcpResource {
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://global-denied',
              mimeType: 'text/plain',
              text: 'resource-denied',
            },
          ],
        };
      }
    }

    try {
      GlobalNameGuard.calls = [];
      app = await createApp({
        baseDir: null,
        imports: [express, mcp],
        preloadModules: [
          GlobalNameGuard,
          GuardGlobalAllowedTool,
          GuardGlobalDeniedTool,
          GuardGlobalAllowedPrompt,
          GuardGlobalDeniedPrompt,
          GuardGlobalAllowedResource,
          GuardGlobalDeniedResource,
        ],
        globalConfig: {
          express: {
            keys: ['test'],
            port: 7030,
          },
          mcp: mcpConfig('test-global-guard-mcp'),
        },
        loggerFactory: new DefaultConsoleLoggerFactory(),
        async onReady(container) {
          const mcpFramework = await container.getAsync(mcp.MidwayMCPFramework);
          mcpFramework.getApplication().useGuard(GlobalNameGuard);
        },
      });

      const client = await clientManager.createTestStreamHTTPClient(
        'http://localhost:7030/mcp',
        'test-global-guard-client'
      );

      const allowedTool = await client.callTool({
        name: 'guardGlobalAllowedTool',
        arguments: {},
      });
      expect(allowedTool.isError).toBeFalsy();
      expect(allowedTool.content[0]?.text).toEqual('tool-allowed');

      await expectRejected(
        () =>
          client.callTool({
            name: 'guardGlobalDeniedTool',
            arguments: {},
          }),
        'guardGlobalDeniedTool'
      );

      const allowedPrompt = await client.getPrompt({
        name: 'guardGlobalAllowedPrompt',
        arguments: {},
      });
      expect((allowedPrompt.messages[0].content as any).text).toEqual(
        'prompt-allowed'
      );

      await expectRejected(
        () =>
          client.getPrompt({
            name: 'guardGlobalDeniedPrompt',
            arguments: {},
          }),
        'guardGlobalDeniedPrompt'
      );

      const allowedResource = await client.readResource({
        uri: 'guard://global-allowed',
      });
      expect((allowedResource.contents[0] as any).text).toEqual(
        'resource-allowed'
      );

      await expectRejected(
        () => client.readResource({ uri: 'guard://global-denied' }),
        'guardGlobalDeniedResource'
      );

      const methodNames = GlobalNameGuard.calls.map(item => item.methodName);
      expect(methodNames).toEqual(
        expect.arrayContaining(['execute', 'generate', 'handle'])
      );
    } finally {
      await clientManager.closeAllClients();
      if (app) {
        await close(app);
      }
    }
  });

  it('should support class-level and method-level @UseGuard on Tool/Prompt/Resource', async () => {
    const clientManager = new SSEMCPClientManager();
    let app: any;

    @Guard()
    class AllowGuard implements IGuard<mcp.Context> {
      async canActivate(): Promise<boolean> {
        return true;
      }
    }

    @Guard()
    class RejectGuard implements IGuard<mcp.Context> {
      async canActivate(): Promise<boolean> {
        return false;
      }
    }

    @UseGuard(AllowGuard)
    @mcp.Tool('guardClassAllowedTool', { description: 'class allow tool' })
    class GuardClassAllowedTool implements mcp.IMcpTool {
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'class-tool-allowed' }] };
      }
    }

    @UseGuard(RejectGuard)
    @mcp.Tool('guardClassDeniedTool', { description: 'class deny tool' })
    class GuardClassDeniedTool implements mcp.IMcpTool {
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'class-tool-denied' }] };
      }
    }

    @mcp.Tool('guardMethodAllowedTool', { description: 'method allow tool' })
    class GuardMethodAllowedTool implements mcp.IMcpTool {
      @UseGuard(AllowGuard)
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'method-tool-allowed' }] };
      }
    }

    @mcp.Tool('guardMethodDeniedTool', { description: 'method deny tool' })
    class GuardMethodDeniedTool implements mcp.IMcpTool {
      @UseGuard(RejectGuard)
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'method-tool-denied' }] };
      }
    }

    @UseGuard(AllowGuard)
    @mcp.Prompt('guardClassAllowedPrompt', { description: 'class allow prompt' })
    class GuardClassAllowedPrompt implements mcp.IMcpPrompt {
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'class-prompt-allowed' },
            },
          ],
        };
      }
    }

    @UseGuard(RejectGuard)
    @mcp.Prompt('guardClassDeniedPrompt', { description: 'class deny prompt' })
    class GuardClassDeniedPrompt implements mcp.IMcpPrompt {
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'class-prompt-denied' },
            },
          ],
        };
      }
    }

    @mcp.Prompt('guardMethodAllowedPrompt', { description: 'method allow prompt' })
    class GuardMethodAllowedPrompt implements mcp.IMcpPrompt {
      @UseGuard(AllowGuard)
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'method-prompt-allowed' },
            },
          ],
        };
      }
    }

    @mcp.Prompt('guardMethodDeniedPrompt', { description: 'method deny prompt' })
    class GuardMethodDeniedPrompt implements mcp.IMcpPrompt {
      @UseGuard(RejectGuard)
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'method-prompt-denied' },
            },
          ],
        };
      }
    }

    @UseGuard(AllowGuard)
    @mcp.Resource('guardClassAllowedResource', {
      uri: 'guard://class-allowed',
      description: 'class allow resource',
    })
    class GuardClassAllowedResource implements mcp.IMcpResource {
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://class-allowed',
              mimeType: 'text/plain',
              text: 'class-resource-allowed',
            },
          ],
        };
      }
    }

    @UseGuard(RejectGuard)
    @mcp.Resource('guardClassDeniedResource', {
      uri: 'guard://class-denied',
      description: 'class deny resource',
    })
    class GuardClassDeniedResource implements mcp.IMcpResource {
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://class-denied',
              mimeType: 'text/plain',
              text: 'class-resource-denied',
            },
          ],
        };
      }
    }

    @mcp.Resource('guardMethodAllowedResource', {
      uri: 'guard://method-allowed',
      description: 'method allow resource',
    })
    class GuardMethodAllowedResource implements mcp.IMcpResource {
      @UseGuard(AllowGuard)
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://method-allowed',
              mimeType: 'text/plain',
              text: 'method-resource-allowed',
            },
          ],
        };
      }
    }

    @mcp.Resource('guardMethodDeniedResource', {
      uri: 'guard://method-denied',
      description: 'method deny resource',
    })
    class GuardMethodDeniedResource implements mcp.IMcpResource {
      @UseGuard(RejectGuard)
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://method-denied',
              mimeType: 'text/plain',
              text: 'method-resource-denied',
            },
          ],
        };
      }
    }

    try {
      app = await createApp({
        baseDir: null,
        imports: [express, mcp],
        preloadModules: [
          AllowGuard,
          RejectGuard,
          GuardClassAllowedTool,
          GuardClassDeniedTool,
          GuardMethodAllowedTool,
          GuardMethodDeniedTool,
          GuardClassAllowedPrompt,
          GuardClassDeniedPrompt,
          GuardMethodAllowedPrompt,
          GuardMethodDeniedPrompt,
          GuardClassAllowedResource,
          GuardClassDeniedResource,
          GuardMethodAllowedResource,
          GuardMethodDeniedResource,
        ],
        globalConfig: {
          express: {
            keys: ['test'],
            port: 7031,
          },
          mcp: mcpConfig('test-decorator-guard-mcp'),
        },
        loggerFactory: new DefaultConsoleLoggerFactory(),
      });

      const client = await clientManager.createTestStreamHTTPClient(
        'http://localhost:7031/mcp',
        'test-decorator-guard-client'
      );

      const classTool = await client.callTool({
        name: 'guardClassAllowedTool',
        arguments: {},
      });
      expect(classTool.content[0]?.text).toEqual('class-tool-allowed');
      await expectRejected(
        () => client.callTool({ name: 'guardClassDeniedTool', arguments: {} }),
        'guardClassDeniedTool'
      );

      const methodTool = await client.callTool({
        name: 'guardMethodAllowedTool',
        arguments: {},
      });
      expect(methodTool.content[0]?.text).toEqual('method-tool-allowed');
      await expectRejected(
        () => client.callTool({ name: 'guardMethodDeniedTool', arguments: {} }),
        'guardMethodDeniedTool'
      );

      const classPrompt = await client.getPrompt({
        name: 'guardClassAllowedPrompt',
        arguments: {},
      });
      expect((classPrompt.messages[0].content as any).text).toEqual(
        'class-prompt-allowed'
      );
      await expectRejected(
        () =>
          client.getPrompt({
            name: 'guardClassDeniedPrompt',
            arguments: {},
          }),
        'guardClassDeniedPrompt'
      );

      const methodPrompt = await client.getPrompt({
        name: 'guardMethodAllowedPrompt',
        arguments: {},
      });
      expect((methodPrompt.messages[0].content as any).text).toEqual(
        'method-prompt-allowed'
      );
      await expectRejected(
        () =>
          client.getPrompt({
            name: 'guardMethodDeniedPrompt',
            arguments: {},
          }),
        'guardMethodDeniedPrompt'
      );

      const classResource = await client.readResource({
        uri: 'guard://class-allowed',
      });
      expect((classResource.contents[0] as any).text).toEqual(
        'class-resource-allowed'
      );
      await expectRejected(
        () => client.readResource({ uri: 'guard://class-denied' }),
        'guardClassDeniedResource'
      );

      const methodResource = await client.readResource({
        uri: 'guard://method-allowed',
      });
      expect((methodResource.contents[0] as any).text).toEqual(
        'method-resource-allowed'
      );
      await expectRejected(
        () => client.readResource({ uri: 'guard://method-denied' }),
        'guardMethodDeniedResource'
      );
    } finally {
      await clientManager.closeAllClients();
      if (app) {
        await close(app);
      }
    }
  });

  it('should let Guard read custom metadata and ctx.authInfo', async () => {
    const clientManager = new SSEMCPClientManager();
    let app: any;

    @Guard()
    class RoleAuthGuard implements IGuard<mcp.Context> {
      static calls: Array<{
        methodName: string;
        role?: string;
        hasAuthInfo: boolean;
      }> = [];

      async canActivate(
        ctx: mcp.Context,
        supplierClz: new (...args) => any,
        methodName: string
      ): Promise<boolean> {
        const roles =
          MetadataManager.getMetadata<string[]>(
            ROLE_META_KEY,
            supplierClz,
            methodName
          ) || [];
        const userRole = ctx.authInfo?.extra?.role as string | undefined;
        RoleAuthGuard.calls.push({
          methodName,
          role: userRole,
          hasAuthInfo: !!ctx.authInfo,
        });
        if (!roles.length) {
          return true;
        }
        return !!userRole && roles.includes(userRole);
      }
    }

    @mcp.Tool('guardRoleAdminTool', { description: 'admin only tool' })
    class GuardRoleAdminTool implements mcp.IMcpTool {
      @Role('admin')
      async execute(): Promise<CallToolResult> {
        return { content: [{ type: 'text', text: 'role-tool-ok' }] };
      }
    }

    @mcp.Prompt('guardRoleAdminPrompt', { description: 'admin only prompt' })
    class GuardRoleAdminPrompt implements mcp.IMcpPrompt {
      @Role('admin')
      async generate(): Promise<GetPromptResult> {
        return {
          messages: [
            {
              role: 'user',
              content: { type: 'text', text: 'role-prompt-ok' },
            },
          ],
        };
      }
    }

    @mcp.Resource('guardRoleAdminResource', {
      uri: 'guard://role-admin',
      description: 'admin only resource',
    })
    class GuardRoleAdminResource implements mcp.IMcpResource {
      @Role('admin')
      async handle(): Promise<ReadResourceResult> {
        return {
          contents: [
            {
              uri: 'guard://role-admin',
              mimeType: 'text/plain',
              text: 'role-resource-ok',
            },
          ],
        };
      }
    }

    try {
      RoleAuthGuard.calls = [];
      app = await createApp({
        baseDir: null,
        imports: [express, mcp],
        preloadModules: [
          RoleAuthGuard,
          GuardRoleAdminTool,
          GuardRoleAdminPrompt,
          GuardRoleAdminResource,
        ],
        globalConfig: {
          express: {
            keys: ['test'],
            port: 7032,
          },
          mcp: {
            ...mcpConfig('test-role-guard-mcp'),
            enableJwtAuthHelper: true,
          },
          jwt: {
            secret: 'test-jwt-secret-key-for-mcp-guard',
            sign: {
              expiresIn: '1h',
            },
          },
        },
        loggerFactory: new DefaultConsoleLoggerFactory(),
        async onReady(container) {
          const mcpFramework = await container.getAsync(mcp.MidwayMCPFramework);
          mcpFramework.getApplication().useGuard(RoleAuthGuard);
        },
      });

      const jwtService = await app
        .getApplicationContext()
        .getAsync(JwtService);

      const adminToken = await jwtService.sign({
        sub: 'admin-1',
        aud: 'test-mcp-client',
        scope: 'mcp:read mcp:write',
        role: 'admin',
      });
      const userToken = await jwtService.sign({
        sub: 'user-1',
        aud: 'test-mcp-client',
        scope: 'mcp:read',
        role: 'user',
      });

      const adminClient = await clientManager.createTestStreamHTTPClient(
        'http://localhost:7032/mcp',
        'test-role-admin-client',
        `Bearer ${adminToken}`
      );
      const userClient = await clientManager.createTestStreamHTTPClient(
        'http://localhost:7032/mcp',
        'test-role-user-client',
        `Bearer ${userToken}`
      );

      const toolResult = await adminClient.callTool({
        name: 'guardRoleAdminTool',
        arguments: {},
      });
      expect(toolResult.isError).toBeFalsy();
      expect(toolResult.content[0]?.text).toEqual('role-tool-ok');

      const promptResult = await adminClient.getPrompt({
        name: 'guardRoleAdminPrompt',
        arguments: {},
      });
      expect((promptResult.messages[0].content as any).text).toEqual(
        'role-prompt-ok'
      );

      const resourceResult = await adminClient.readResource({
        uri: 'guard://role-admin',
      });
      expect((resourceResult.contents[0] as any).text).toEqual(
        'role-resource-ok'
      );

      await expectRejected(
        () =>
          userClient.callTool({
            name: 'guardRoleAdminTool',
            arguments: {},
          }),
        'user calling guardRoleAdminTool'
      );
      await expectRejected(
        () =>
          userClient.getPrompt({
            name: 'guardRoleAdminPrompt',
            arguments: {},
          }),
        'user calling guardRoleAdminPrompt'
      );
      await expectRejected(
        () => userClient.readResource({ uri: 'guard://role-admin' }),
        'user calling guardRoleAdminResource'
      );

      const adminCalls = RoleAuthGuard.calls.filter(
        item => item.role === 'admin'
      );
      expect(adminCalls.some(item => item.hasAuthInfo)).toBeTruthy();
      expect(adminCalls.map(item => item.methodName)).toEqual(
        expect.arrayContaining(['execute', 'generate', 'handle'])
      );
    } finally {
      await clientManager.closeAllClients();
      if (app) {
        await close(app);
      }
    }
  });
});
