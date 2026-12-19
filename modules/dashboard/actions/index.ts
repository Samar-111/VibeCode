"use server";

import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import { revalidatePath } from "next/cache";

export const toggleStarMarked = async (
  playgroundId: string,
  isChecked: boolean
) => {
  const user = await currentUser();
  const userId = user?.id;
  if (!userId) {
    throw new Error("Unauthorized");
  }

  try {
    const ownedPlayground = await db.playground.findFirst({
      where: {
        id: playgroundId,
        userId,
      },
      select: { id: true },
    });

    if (!ownedPlayground) {
      return { success: false, error: "Playground not found" };
    }

    if (isChecked) {
      await db.starMark.upsert({
        where: {
          userId_playgroundId: {
            userId,
            playgroundId,
          },
        },
        update: {
          isMarked: true,
        },
        create: {
          userId,
          playgroundId,
          isMarked: true,
        },
      });
    } else {
      await db.starMark.deleteMany({
        where: {
          userId,
          playgroundId,
        },
      });
    }

    revalidatePath("/dashboard");
    return { success: true, isMarked: isChecked };
  } catch (error) {
    console.error("Error updating star status:", error);
    return { success: false, error: "Failed to update favorite status" };
  }
};

export const getAllPlaygroundForUser = async () => {
  const user = await currentUser();
  if (!user?.id) {
    return [];
  }

  try {
    const playground = await db.playground.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            role: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        Starmark: {
          where: {
            userId: user.id,
          },
          select: {
            isMarked: true,
          },
        },
      },
    });

    return playground;
  } catch (error) {
    console.error("Failed to load playgrounds:", error);
    return [];
  }
};

export const createPlayground = async (data: {
  title: string;
  template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";
  description?: string;
}) => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Unauthorized");
  }

  const { template, title, description } = data;

  const playground = await db.playground.create({
    data: {
      title: title.trim() || "Untitled Project",
      description,
      template,
      userId: user.id,
    },
  });

  revalidatePath("/dashboard");
  return playground;
};

export const deleteProjectById = async (id: string) => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Unauthorized");
  }

  const result = await db.playground.deleteMany({
    where: {
      id,
      userId: user.id,
    },
  });

  if (result.count === 0) {
    throw new Error("Playground not found or access denied");
  }

  revalidatePath("/dashboard");
};

export const editProjectById = async (
  id: string,
  data: { title: string; description: string }
) => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Unauthorized");
  }

  const existing = await db.playground.findFirst({
    where: {
      id,
      userId: user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Playground not found or access denied");
  }

  await db.playground.update({
    where: {
      id: existing.id,
    },
    data: {
      title: data.title,
      description: data.description,
    },
  });
  revalidatePath("/dashboard");
};

export const duplicateProjectById = async (id: string) => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Unauthorized");
  }

  const originalPlayground = await db.playground.findFirst({
    where: {
      id,
      userId: user.id,
    },
    include: {
      templateFiles: true,
    },
  });

  if (!originalPlayground) {
    throw new Error("Original playground not found");
  }

  const duplicatedPlayground = await db.playground.create({
    data: {
      title: `${originalPlayground.title} (Copy)`,
      description: originalPlayground.description,
      template: originalPlayground.template,
      userId: user.id,
    },
  });

  if (originalPlayground.templateFiles.length > 0) {
    const fileContent = originalPlayground.templateFiles[0].content;
    if (fileContent !== undefined && fileContent !== null) {
      await db.templateFile.create({
        data: {
          playgroundId: duplicatedPlayground.id,
          content: fileContent,
        },
      });
    }
  }

  revalidatePath("/dashboard");
  return duplicatedPlayground;
};
