"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "../auth/auth";
import connectDB from "../db";
import { Board, Column, JobApplication } from "../models";

interface JobApplicationData {
  company: string;
  position: string;
  location?: string;
  notes?: string;
  salary?: string;
  jobUrl?: string;
  columnId: string;
  boardId: string;
  tags?: string[];
  description?: string;
}

export async function createJobApplication(data: JobApplicationData) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const {
    company,
    position,
    location,
    notes,
    salary,
    jobUrl,
    columnId,
    boardId,
    tags,
    description,
  } = data;

  if (!company || !position || !columnId || !boardId) {
    return { error: "Missing required fields" };
  }

  // Verify board ownership
  const board = await Board.findOne({
    _id: boardId,
    userId: session.user.id,
  });

  if (!board) {
    return { error: "Board not found" };
  }

  // Verify column belongs to board
  const column = await Column.findOne({
    _id: columnId,
    boardId: boardId,
  });

  if (!column) {
    return { error: "Column not found" };
  }

  const maxOrder = (await JobApplication.findOne({ columnId })
    .sort({ order: -1 })
    .select("order")
    .lean()) as { order: number } | null;

  const jobApplication = await JobApplication.create({
    company,
    position,
    location,
    notes,
    salary,
    jobUrl,
    columnId,
    boardId,
    userId: session.user.id,
    tags: tags || [],
    description,
    status: "applied",
    order: maxOrder !== null ? maxOrder.order + 1 : 0,
  });

  await Column.findByIdAndUpdate(columnId, {
    $push: { jobApplications: jobApplication._id },
  });

  revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(jobApplication)) };
}

export async function updateJobApplication(
  id: string,
  updates: {
    company?: string;
    position?: string;
    location?: string;
    notes?: string;
    salary?: string;
    jobUrl?: string;
    columnId?: string;
    order?: number;
    tags?: string[];
    description?: string;
  }
) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const jobApplication = await JobApplication.findById(id);

  if (!jobApplication) {
    return { error: "Job application not found" };
  }

  if (jobApplication.userId.toString() !== session.user.id) {
    return { error: "Unauthorized" };
  }

  const { columnId, order, ...otherUpdates } = updates;

  const currentColumnId = jobApplication.columnId.toString();
  const newColumnId = columnId?.toString() || currentColumnId;
  const isMovingToDifferentColumn = newColumnId !== currentColumnId;

  // Apply standard text/field updates first
  if (Object.keys(otherUpdates).length > 0) {
    await JobApplication.findByIdAndUpdate(id, { $set: otherUpdates });
  }

  if (isMovingToDifferentColumn) {
    // 1. Remove from old column & re-index old column cleanly
    await Column.findByIdAndUpdate(currentColumnId, {
      $pull: { jobApplications: id },
    });

    const remainingInOld = await JobApplication.find({
      columnId: currentColumnId,
      _id: { $ne: id },
    }).sort({ order: 1 });

    for (let i = 0; i < remainingInOld.length; i++) {
      await JobApplication.findByIdAndUpdate(remainingInOld[i]._id, {
        $set: { order: i },
      });
    }

    // 2. Insert into target column at target index and re-index all items cleanly
    const jobsInTarget = await JobApplication.find({
      columnId: newColumnId,
      _id: { $ne: id },
    }).sort({ order: 1 });

    const targetIndex =
      order !== undefined && order !== null
        ? Math.max(0, Math.min(order, jobsInTarget.length))
        : jobsInTarget.length;

    const orderedIds = jobsInTarget.map((j) => j._id.toString());
    orderedIds.splice(targetIndex, 0, id);

    await JobApplication.findByIdAndUpdate(id, {
      $set: { columnId: newColumnId, order: targetIndex },
    });

    for (let i = 0; i < orderedIds.length; i++) {
      await JobApplication.findByIdAndUpdate(orderedIds[i], {
        $set: { order: i },
      });
    }

    await Column.findByIdAndUpdate(newColumnId, {
      $set: { jobApplications: orderedIds },
    });
  } else if (order !== undefined && order !== null) {
    // Reordering within the same column
    const otherJobs = await JobApplication.find({
      columnId: currentColumnId,
      _id: { $ne: id },
    }).sort({ order: 1 });

    const targetIndex = Math.max(0, Math.min(order, otherJobs.length));
    const orderedIds = otherJobs.map((j) => j._id.toString());
    orderedIds.splice(targetIndex, 0, id);

    for (let i = 0; i < orderedIds.length; i++) {
      await JobApplication.findByIdAndUpdate(orderedIds[i], {
        $set: { order: i },
      });
    }

    await Column.findByIdAndUpdate(currentColumnId, {
      $set: { jobApplications: orderedIds },
    });
  }

  const updated = await JobApplication.findById(id).lean();

  revalidatePath("/dashboard");

  return { data: JSON.parse(JSON.stringify(updated)) };
}

export async function deleteJobApplication(id: string) {
  const session = await getSession();

  if (!session?.user) {
    return { error: "Unauthorized" };
  }

  await connectDB();

  const jobApplication = await JobApplication.findById(id);

  if (!jobApplication) {
    return { error: "Job application not found" };
  }

  if (jobApplication.userId.toString() !== session.user.id) {
    return { error: "Unauthorized" };
  }

  await Column.findByIdAndUpdate(jobApplication.columnId, {
    $pull: { jobApplications: id },
  });

  await JobApplication.deleteOne({ _id: id });
  revalidatePath("/dashboard");

  return { success: true };
}