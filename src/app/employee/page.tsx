import type { Metadata } from "next";

import TaskBoard from "@/components/employee/TaskBoard";

export const metadata: Metadata = {
  title: "My Tasks · Eventra",
};

export default function EmployeePage() {
  return <TaskBoard />;
}
