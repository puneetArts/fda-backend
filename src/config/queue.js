import Bull from "bull";

const notificationQueue = new Bull("notifications", {
  redis: process.env.REDIS_URL,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

notificationQueue.process(async (job) => {
  const { type, phone, data } = job.data;
  if (type === "ORDER_PLACED") {
    console.log(`[NOTIFY] SMS to ${phone}: Your order #${data.orderId} has been placed.`);
  }
  if (type === "ORDER_STATUS_UPDATE") {
    console.log(`[NOTIFY] SMS to ${phone}: Your order status is now ${data.status}.`);
  }
});

notificationQueue.on("failed", (job, err) => {
  console.error(`[QUEUE] Job ${job.id} failed:`, err.message);
});

export { notificationQueue };
