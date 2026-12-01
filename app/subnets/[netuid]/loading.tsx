import { PageSkeleton } from "@/components/page-skeleton";

export default function Loading() {
  return <PageSkeleton blocks={2} label="Loading the workbench" />;
}
