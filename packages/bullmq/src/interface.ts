import {
  IMidwayApplication,
  IMidwayContext,
  NextFunction as BaseNextFunction,
} from '@midwayjs/core';
import { WorkerOptions, QueueOptions, Job, ConnectionOptions } from 'bullmq';

export interface IProcessor {
  execute(data: any, job: Job, token?: string): Promise<any>;
}

export interface Application extends IMidwayApplication<Context> {}
export type NextFunction = BaseNextFunction;

export interface Context extends IMidwayContext {
  jobId: string;
  job: Job;
  from: new (...args) => IProcessor;
}

export interface BullMQConfig {
  defaultConnection?: ConnectionOptions;
  defaultPrefix?: string;
  defaultQueueOptions?: Partial<QueueOptions>;
  defaultWorkerOptions?: Partial<WorkerOptions>;
  /**
   * Worker (consumer) options.
   *
   * Set `enable` to `false` for producer-only processes (for example an API
   * process that only enqueues jobs). `@Processor` metadata is still loaded
   * and queues are still created with the decorator `queueOptions`, so
   * `getQueue(name)` works without a second `createQueue()` that duplicates
   * options. Workers, repeat job registration, and `clearRepeatJobWhenStart`
   * / job scheduler maintenance are skipped.
   *
   * Default: `{ enable: true }` (same consumer behavior as before this flag).
   */
  worker?: {
    /**
     * Whether to start Workers and register repeat jobs from `@Processor`.
     * Default: `true`.
     */
    enable?: boolean;
  };
  clearRepeatJobWhenStart?: boolean;
  contextLoggerApplyLogger?: string;
  contextLoggerFormat?: (info: any) => string;
}
