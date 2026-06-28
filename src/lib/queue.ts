import { Queue, Worker, type Job } from "bullmq";
import { config } from "@/lib/config";

const QUEUE_NAME = "sms-bulk";

const connectionOptions = {
  url: config.redis.url,
  maxRetriesPerRequest: null as null,
};

export interface SmsJobData {
  recipient: string;
  message: string;
  smsLogId: string;
  batchId: string;
}

let smsQueue: Queue | null = null;

export function getSmsQueue(): Queue {
  if (!smsQueue) {
    smsQueue = new Queue(QUEUE_NAME, {
      connection: connectionOptions,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    });
  }
  return smsQueue;
}

export type SmsProcessor = (job: Job<SmsJobData>) => Promise<void>;

let worker: Worker | null = null;

export function startSmsWorker(processor: SmsProcessor): Worker {
  if (worker) return worker;

  worker = new Worker(QUEUE_NAME, processor, {
    connection: connectionOptions,
    concurrency: 5,
  });

  worker.on("failed", (job, err) => {
    console.error(`SMS job ${job?.id} failed:`, err.message);
  });

  return worker;
}

export async function enqueueBulkSms(
  jobs: SmsJobData[],
): Promise<string[]> {
  const queue = getSmsQueue();
  const jobIds: string[] = [];

  for (const data of jobs) {
    const job = await queue.add("send-sms", data, {
      jobId: data.smsLogId,
    });
    jobIds.push(job.id ?? data.smsLogId);
  }

  return jobIds;
}
