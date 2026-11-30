-- Quick Lists L2: a task's "Do it on" day becomes optional, and a task gains an
-- optional "Deadline" day. Additive: dropping NOT NULL loosens a rule and
-- removes no data; every existing task keeps its dueDate and gets no deadline.
ALTER TABLE "Task" ALTER COLUMN "dueDate" DROP NOT NULL;

ALTER TABLE "Task" ADD COLUMN "deadline" TIMESTAMP(3);

CREATE INDEX "Task_deadline_idx" ON "Task"("deadline");
