"use client";

import React, { useEffect, useState } from "react";
import { Board, Column, JobApplication } from "@/lib/models/models.types";
import {
  Calendar,
  CheckCircle2,
  Mic,
  Award,
  XCircle,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import CreateJobApplicationDialog from "./create-job-dialog";
import JobApplicationCard from "./job-application-card";
import { updateJobApplication } from "@/lib/actions/job-applications";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface KanbanBoardProps {
  board: Board;
  userId: string;
}

interface ColConfig {
  color: string;
  icon: React.ReactNode;
}

const COLUMN_CONFIG: Array<ColConfig> = [
  {
    color: "bg-cyan-500",
    icon: <Calendar className="h-4 w-4" />,
  },
  {
    color: "bg-purple-500",
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  {
    color: "bg-green-500",
    icon: <Mic className="h-4 w-4" />,
  },
  {
    color: "bg-yellow-500",
    icon: <Award className="h-4 w-4" />,
  },
  {
    color: "bg-red-500",
    icon: <XCircle className="h-4 w-4" />,
  },
];

function SortableJobCard({
  job,
  columns,
}: {
  job: JobApplication;
  columns: Column[];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: job._id,
    data: {
      type: "Job",
      job,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <JobApplicationCard
        job={job}
        columns={columns}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function DroppableColumn({
  column,
  config,
  boardId,
  columns,
}: {
  column: Column;
  config: ColConfig;
  boardId: string;
  columns: Column[];
}) {
  const { setNodeRef } = useDroppable({
    id: column._id,
    data: {
      type: "Column",
      column,
    },
  });

  const jobs = column.jobApplications || [];
  const jobIds = jobs.map((j) => j._id);

  return (
    <Card>
      <CardHeader className={`${config.color} text-white rounded-t-lg`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {config.icon}
            <CardTitle className="text-sm font-semibold">
              {column.name}
            </CardTitle>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-white/20 focus:outline-none">
              <MoreVertical className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Column
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent
        ref={setNodeRef}
        className="space-y-2 pt-4 bg-gray-50/50 min-h-[400px] rounded-b-lg"
      >
        <SortableContext items={jobIds} strategy={verticalListSortingStrategy}>
          {jobs.map((job, key) => (
            <SortableJobCard
              key={job._id || key}
              job={job}
              columns={columns}
            />
          ))}
        </SortableContext>
        <CreateJobApplicationDialog columnId={column._id} boardId={boardId} />
      </CardContent>
    </Card>
  );
}

export default function KanbanBoard({ board }: KanbanBoardProps) {
  const sortColumnsWithJobs = (cols: Column[]) =>
    cols.map((col) => ({
      ...col,
      jobApplications: [...(col.jobApplications || [])].sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      ),
    }));

  const [columns, setColumns] = useState<Column[]>(() =>
    sortColumnsWithJobs(board.columns)
  );
  const [activeJob, setActiveJob] = useState<JobApplication | null>(null);

  useEffect(() => {
    setColumns(sortColumnsWithJobs(board.columns));
  }, [board.columns]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  function findColumnByJobId(jobId: string) {
    return columns.find((col) =>
      (col.jobApplications || []).some((j) => j._id === jobId)
    );
  }

  function handleDragStart(event: DragStartEvent) {
    const activeData = event.active.data.current;
    if (activeData?.type === "Job") {
      setActiveJob(activeData.job);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId === overId) return;

    const activeColumn = findColumnByJobId(activeId);
    const overColumn =
      findColumnByJobId(overId) ||
      columns.find((col) => col._id === overId);

    if (!activeColumn || !overColumn || activeColumn._id === overColumn._id) {
      return;
    }

    setColumns((prev) => {
      const sourceCol = prev.find((c) => c._id === activeColumn._id);
      const targetCol = prev.find((c) => c._id === overColumn._id);
      if (!sourceCol || !targetCol) return prev;

      const sourceJobs = [...(sourceCol.jobApplications || [])];
      const targetJobs = [...(targetCol.jobApplications || [])];

      const activeIndex = sourceJobs.findIndex((j) => j._id === activeId);
      if (activeIndex === -1) return prev;

      const [movedJob] = sourceJobs.splice(activeIndex, 1);
      const updatedJob = { ...movedJob, columnId: targetCol._id };

      const overIndex = targetJobs.findIndex((j) => j._id === overId);
      const insertIndex = overIndex >= 0 ? overIndex : targetJobs.length;
      targetJobs.splice(insertIndex, 0, updatedJob);

      return prev.map((col) => {
        if (col._id === sourceCol._id) {
          return { ...col, jobApplications: sourceJobs };
        }
        if (col._id === targetCol._id) {
          return { ...col, jobApplications: targetJobs };
        }
        return col;
      });
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveJob(null);

    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const targetColumn =
      findColumnByJobId(activeId) ||
      findColumnByJobId(overId) ||
      columns.find((col) => col._id === overId);

    if (!targetColumn) return;

    const columnJobs = [...(targetColumn.jobApplications || [])];
    const oldIndex = columnJobs.findIndex((j) => j._id === activeId);
    const overIndex = columnJobs.findIndex((j) => j._id === overId);

    if (oldIndex === -1) return;

    const newIndex = overIndex >= 0 ? overIndex : oldIndex;
    const reorderedJobs =
      oldIndex !== newIndex
        ? arrayMove(columnJobs, oldIndex, newIndex)
        : columnJobs;

    setColumns((prev) =>
      prev.map((col) =>
        col._id === targetColumn._id
          ? { ...col, jobApplications: reorderedJobs }
          : col
      )
    );

    const result = await updateJobApplication(activeId, {
      columnId: targetColumn._id,
      order: newIndex,
    });

    if (result?.error) {
      console.error("Failed to save drag-and-drop:", result.error);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {columns.map((col, key) => {
          const config = COLUMN_CONFIG[key] || {
            color: "bg-gray-500",
            icon: <Calendar className="h-4 w-4" />,
          };
          return (
            <DroppableColumn
              key={col._id || key}
              column={col}
              config={config}
              boardId={board._id}
              columns={columns}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeJob ? (
          <JobApplicationCard job={activeJob} columns={columns} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}