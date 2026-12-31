import { BullMQConfig } from '../interface';

export const bullmq: BullMQConfig = {
  defaultPrefix: '{midway-bullmq}',
  defaultQueueOptions: {
    defaultJobOptions: {
      removeOnComplete: 3,
      removeOnFail: 10,
    },
  },
  defaultWorkerOptions: {
    concurrency: 1,
  },
  worker: {
    enable: true,
  },
  clearRepeatJobWhenStart: true,
};

export const midwayLogger = {
  clients: {
    bullMQLogger: {
      fileLogName: 'midway-bullmq.log',
      contextFormat: info => {
        const { jobId, from } = info.ctx;
        return `${info.timestamp} ${info.LEVEL} ${info.pid} [${jobId} ${from.name}] ${info.message}`;
      },
    },
  },
};
