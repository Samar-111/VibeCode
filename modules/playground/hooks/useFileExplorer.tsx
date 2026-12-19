import { create } from "zustand";
import { toast } from "sonner";
import type { WebContainer } from "@webcontainer/api";

import { TemplateFile, TemplateFolder } from "../lib/path-to-json";
import { generateFileId } from "../lib";

export interface OpenFile extends TemplateFile {
  id: string;
  hasUnsavedChanges: boolean;
  content: string;
  originalContent: string;
}

function isValidSegmentName(name: string): boolean {
  if (!name || !name.trim()) return false;
  if (name.includes("/") || name.includes("\\") || name.includes("..")) {
    return false;
  }
  return true;
}

interface FileExplorerState {
  playgroundId: string;
  templateData: TemplateFolder | null;
  openFiles: OpenFile[];
  activeFileId: string | null;
  editorContent: string;

  setPlaygroundId: (id: string) => void;
  setTemplateData: (data: TemplateFolder | null) => void;
  setEditorContent: (content: string) => void;
  setOpenFiles: (files: OpenFile[]) => void;
  setActiveFileId: (fileId: string | null) => void;
  resetExplorer: () => void;

  openFile: (file: TemplateFile) => void;
  closeFile: (fileId: string) => void;
  closeAllFiles: () => void;

  handleAddFile: (
    newFile: TemplateFile,
    parentPath: string,
    writeFileSync: (filePath: string, content: string) => Promise<void>,
    instance: WebContainer | null,
    saveTemplateData: (data: TemplateFolder) => Promise<void>
  ) => Promise<void>;

  handleAddFolder: (
    newFolder: TemplateFolder,
    parentPath: string,
    instance: WebContainer | null,
    saveTemplateData: (data: TemplateFolder) => Promise<void>
  ) => Promise<void>;

  handleDeleteFile: (
    file: TemplateFile,
    parentPath: string,
    saveTemplateData: (data: TemplateFolder) => Promise<void>,
    instance?: WebContainer | null
  ) => Promise<void>;

  handleDeleteFolder: (
    folder: TemplateFolder,
    parentPath: string,
    saveTemplateData: (data: TemplateFolder) => Promise<void>,
    instance?: WebContainer | null
  ) => Promise<void>;

  handleRenameFile: (
    file: TemplateFile,
    newFilename: string,
    newExtension: string,
    parentPath: string,
    saveTemplateData: (data: TemplateFolder) => Promise<void>,
    instance?: WebContainer | null
  ) => Promise<void>;

  handleRenameFolder: (
    folder: TemplateFolder,
    newFolderName: string,
    parentPath: string,
    saveTemplateData: (data: TemplateFolder) => Promise<void>,
    instance?: WebContainer | null
  ) => Promise<void>;

  updateFileContent: (fileId: string, content: string) => void;
}

export const useFileExplorer = create<FileExplorerState>((set, get) => ({
  templateData: null,
  playgroundId: "",
  openFiles: [] satisfies OpenFile[],
  activeFileId: null,
  editorContent: "",

  setTemplateData: (data) => set({ templateData: data }),
  setPlaygroundId(id) {
    set({ playgroundId: id });
  },
  setEditorContent: (content) => set({ editorContent: content }),
  setOpenFiles: (files) => set({ openFiles: files }),
  setActiveFileId: (fileId) => set({ activeFileId: fileId }),
  resetExplorer: () =>
    set({
      templateData: null,
      openFiles: [],
      activeFileId: null,
      editorContent: "",
    }),

  openFile: (file) => {
    const currentTemplate = get().templateData;
    if (!currentTemplate) return;
    const fileId = generateFileId(file, currentTemplate);
    const { openFiles } = get();
    const existingFile = openFiles.find((f) => f.id === fileId);

    if (existingFile) {
      set({ activeFileId: fileId, editorContent: existingFile.content });
      return;
    }

    const newOpenFile: OpenFile = {
      ...file,
      id: fileId,
      hasUnsavedChanges: false,
      content: file.content || "",
      originalContent: file.content || "",
    };

    set((state) => ({
      openFiles: [...state.openFiles, newOpenFile],
      activeFileId: fileId,
      editorContent: file.content || "",
    }));
  },

  closeFile: (fileId) => {
    const { openFiles, activeFileId } = get();
    const newFiles = openFiles.filter((f) => f.id !== fileId);

    let newActiveFileId = activeFileId;
    let newEditorContent = get().editorContent;

    if (activeFileId === fileId) {
      if (newFiles.length > 0) {
        const lastFile = newFiles[newFiles.length - 1];
        newActiveFileId = lastFile.id;
        newEditorContent = lastFile.content;
      } else {
        newActiveFileId = null;
        newEditorContent = "";
      }
    }

    set({
      openFiles: newFiles,
      activeFileId: newActiveFileId,
      editorContent: newEditorContent,
    });
  },

  closeAllFiles: () => {
    set({
      openFiles: [],
      activeFileId: null,
      editorContent: "",
    });
  },

  handleAddFile: async (
    newFile,
    parentPath,
    writeFileSync,
    instance,
    saveTemplateData
  ) => {
    const { templateData } = get();
    if (!templateData) return;

    if (!isValidSegmentName(newFile.filename)) {
      toast.error("Invalid file name");
      return;
    }

    const previousTemplateData = templateData;

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      const duplicate = currentFolder.items.some(
        (item) =>
          !("folderName" in item) &&
          item.filename === newFile.filename &&
          item.fileExtension === newFile.fileExtension
      );

      if (duplicate) {
        toast.error(
          `File "${newFile.filename}.${newFile.fileExtension}" already exists`
        );
        return;
      }

      currentFolder.items.push(newFile);
      await saveTemplateData(updatedTemplateData);
      set({ templateData: updatedTemplateData });
      toast.success(`Created file: ${newFile.filename}.${newFile.fileExtension}`);

      if (writeFileSync && instance) {
        const filePath = parentPath
          ? `${parentPath}/${newFile.filename}.${newFile.fileExtension}`
          : `${newFile.filename}.${newFile.fileExtension}`;
        await writeFileSync(filePath, newFile.content || "");
      }

      get().openFile(newFile);
    } catch (error) {
      set({ templateData: previousTemplateData });
      console.error("Error adding file:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create file"
      );
    }
  },

  handleAddFolder: async (newFolder, parentPath, instance, saveTemplateData) => {
    const { templateData } = get();
    if (!templateData) return;

    if (!isValidSegmentName(newFolder.folderName)) {
      toast.error("Invalid folder name");
      return;
    }

    const previousTemplateData = templateData;

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      const duplicate = currentFolder.items.some(
        (item) => "folderName" in item && item.folderName === newFolder.folderName
      );

      if (duplicate) {
        toast.error(`Folder "${newFolder.folderName}" already exists`);
        return;
      }

      currentFolder.items.push(newFolder);
      await saveTemplateData(updatedTemplateData);
      set({ templateData: updatedTemplateData });
      toast.success(`Created folder: ${newFolder.folderName}`);

      if (instance && instance.fs) {
        const folderPath = parentPath
          ? `${parentPath}/${newFolder.folderName}`
          : newFolder.folderName;
        await instance.fs.mkdir(folderPath, { recursive: true });
      }
    } catch (error) {
      set({ templateData: previousTemplateData });
      console.error("Error adding folder:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create folder"
      );
    }
  },

  handleDeleteFile: async (file, parentPath, saveTemplateData, instance) => {
    const { templateData, openFiles } = get();
    if (!templateData) return;

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      currentFolder.items = currentFolder.items.filter(
        (item) =>
          !("filename" in item) ||
          item.filename !== file.filename ||
          item.fileExtension !== file.fileExtension
      );

      const fileName = file.fileExtension
        ? `${file.filename}.${file.fileExtension}`
        : file.filename;
      const targetPath = parentPath ? `${parentPath}/${fileName}` : fileName;
      const openMatch = openFiles.find((f) => f.id === targetPath);

      if (openMatch) {
        get().closeFile(openMatch.id);
      } else {
        const fallbackId = generateFileId(file, templateData);
        if (openFiles.some((f) => f.id === fallbackId)) {
          get().closeFile(fallbackId);
        }
      }

      await saveTemplateData(updatedTemplateData);
      set({ templateData: updatedTemplateData });

      if (instance?.fs) {
        try {
          await instance.fs.rm(targetPath);
        } catch {
        }
      }

      toast.success(`Deleted file: ${fileName}`);
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error("Failed to delete file");
    }
  },

  handleDeleteFolder: async (folder, parentPath, saveTemplateData, instance) => {
    const { templateData } = get();
    if (!templateData) return;

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      currentFolder.items = currentFolder.items.filter(
        (item) =>
          !("folderName" in item) || item.folderName !== folder.folderName
      );

      const closeFilesInFolder = (
        targetFolder: TemplateFolder,
        currentPath = ""
      ) => {
        targetFolder.items.forEach((item) => {
          if ("filename" in item) {
            const fullName = item.fileExtension
              ? `${item.filename}.${item.fileExtension}`
              : item.filename;
            const fullPath = currentPath ? `${currentPath}/${fullName}` : fullName;
            get().closeFile(fullPath);
          } else if ("folderName" in item) {
            const newPath = currentPath
              ? `${currentPath}/${item.folderName}`
              : item.folderName;
            closeFilesInFolder(item, newPath);
          }
        });
      };

      const deletedFolderPath = parentPath
        ? `${parentPath}/${folder.folderName}`
        : folder.folderName;
      closeFilesInFolder(folder, deletedFolderPath);

      await saveTemplateData(updatedTemplateData);
      set({ templateData: updatedTemplateData });

      if (instance?.fs) {
        try {
          await instance.fs.rm(deletedFolderPath, { recursive: true });
        } catch {
        }
      }

      toast.success(`Deleted folder: ${folder.folderName}`);
    } catch (error) {
      console.error("Error deleting folder:", error);
      toast.error("Failed to delete folder");
    }
  },

  handleRenameFile: async (
    file,
    newFilename,
    newExtension,
    parentPath,
    saveTemplateData,
    instance
  ) => {
    const { templateData, openFiles, activeFileId } = get();
    if (!templateData) return;

    if (!isValidSegmentName(newFilename)) {
      toast.error("Invalid file name");
      return;
    }

    const oldName = file.fileExtension
      ? `${file.filename}.${file.fileExtension}`
      : file.filename;
    const newName = newExtension ? `${newFilename}.${newExtension}` : newFilename;
    const oldPath = parentPath ? `${parentPath}/${oldName}` : oldName;
    const newPath = parentPath ? `${parentPath}/${newName}` : newName;

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      const fileIndex = currentFolder.items.findIndex(
        (item) =>
          "filename" in item &&
          item.filename === file.filename &&
          item.fileExtension === file.fileExtension
      );

      if (fileIndex !== -1) {
        const updatedFile = {
          ...currentFolder.items[fileIndex],
          filename: newFilename,
          fileExtension: newExtension,
        } as TemplateFile;
        currentFolder.items[fileIndex] = updatedFile;

        await saveTemplateData(updatedTemplateData);

        const updatedOpenFiles = openFiles.map((f) =>
          f.id === oldPath
            ? {
                ...f,
                id: newPath,
                filename: newFilename,
                fileExtension: newExtension,
              }
            : f
        );

        set({
          templateData: updatedTemplateData,
          openFiles: updatedOpenFiles,
          activeFileId: activeFileId === oldPath ? newPath : activeFileId,
        });

        if (instance?.fs) {
          try {
            const content = await instance.fs.readFile(oldPath, "utf8");
            await instance.fs.writeFile(newPath, content);
            await instance.fs.rm(oldPath);
          } catch {
          }
        }

        toast.success(`Renamed file to: ${newName}`);
      }
    } catch (error) {
      console.error("Error renaming file:", error);
      toast.error("Failed to rename file");
    }
  },

  handleRenameFolder: async (
    folder,
    newFolderName,
    parentPath,
    saveTemplateData
  ) => {
    const { templateData } = get();
    if (!templateData) return;

    if (!isValidSegmentName(newFolderName)) {
      toast.error("Invalid folder name");
      return;
    }

    try {
      const updatedTemplateData = JSON.parse(
        JSON.stringify(templateData)
      ) as TemplateFolder;
      const pathParts = parentPath.split("/");
      let currentFolder = updatedTemplateData;

      for (const part of pathParts) {
        if (part) {
          const nextFolder = currentFolder.items.find(
            (item) => "folderName" in item && item.folderName === part
          ) as TemplateFolder | undefined;
          if (nextFolder) currentFolder = nextFolder;
        }
      }

      const folderIndex = currentFolder.items.findIndex(
        (item) => "folderName" in item && item.folderName === folder.folderName
      );

      if (folderIndex !== -1) {
        const updatedFolder = {
          ...currentFolder.items[folderIndex],
          folderName: newFolderName,
        } as TemplateFolder;
        currentFolder.items[folderIndex] = updatedFolder;

        await saveTemplateData(updatedTemplateData);
        set({ templateData: updatedTemplateData });
        toast.success(`Renamed folder to: ${newFolderName}`);
      }
    } catch (error) {
      console.error("Error renaming folder:", error);
      toast.error("Failed to rename folder");
    }
  },

  updateFileContent: (fileId, content) => {
    set((state) => ({
      openFiles: state.openFiles.map((file) =>
        file.id === fileId
          ? {
              ...file,
              content,
              hasUnsavedChanges: content !== file.originalContent,
            }
          : file
      ),
      editorContent:
        fileId === state.activeFileId ? content : state.editorContent,
    }));
  },
}));
