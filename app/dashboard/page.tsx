export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { currentUser } from "@/modules/auth/actions";
import {
  deleteProjectById,
  duplicateProjectById,
  editProjectById,
  getAllPlaygroundForUser,
} from "@/modules/dashboard/actions";
import AddNewButton from "@/modules/dashboard/components/add-new";
import AddRepo from "@/modules/dashboard/components/add-repo";
import ProjectListContainer from "@/modules/dashboard/components/project-list-container";
import React from "react";

const Page = async () => {
  const user = await currentUser();
  if (!user?.id) {
    redirect("/auth/sign-in?callbackUrl=/dashboard");
  }

  const playgrounds = await getAllPlaygroundForUser();

  return (
    <div className="flex flex-col justify-start items-center min-h-screen mx-auto max-w-7xl px-4 py-10 w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
        <AddNewButton />
        <AddRepo />
      </div>

      <div className="mt-10 flex flex-col justify-center items-center w-full">
        <ProjectListContainer
          projects={playgrounds || []}
          onDeleteProject={deleteProjectById}
          onUpdateProject={editProjectById}
          onDuplicateProject={duplicateProjectById}
        />
      </div>
    </div>
  );
};

export default Page;
