import { TemplateFile, TemplateFolder } from "./path-to-json";

export function findFilePath(
  file: TemplateFile,
  folder: TemplateFolder,
  pathSoFar: string[] = []
): string | null {
  for (const item of folder.items) {
    if ("folderName" in item) {
      const res = findFilePath(file, item, [...pathSoFar, item.folderName]);
      if (res) return res;
    } else if (item === file) {
      return [
        ...pathSoFar,
        item.filename + (item.fileExtension ? "." + item.fileExtension : ""),
      ].join("/");
    }
  }

  for (const item of folder.items) {
    if ("folderName" in item) {
      const res = findFilePath(file, item, [...pathSoFar, item.folderName]);
      if (res) return res;
    } else if (
      item.filename === file.filename &&
      item.fileExtension === file.fileExtension
    ) {
      return [
        ...pathSoFar,
        item.filename + (item.fileExtension ? "." + item.fileExtension : ""),
      ].join("/");
    }
  }
  return null;
}

export const generateFileId = (
  file: TemplateFile,
  rootFolder: TemplateFolder
): string => {
  const path = findFilePath(file, rootFolder)?.replace(/^\/+/, "") || "";
  const extension = file.fileExtension?.trim();
  const extensionSuffix = extension ? `.${extension}` : "";

  return path || `${file.filename}${extensionSuffix}`;
};

export function updateFileContentAtPath(
  folder: TemplateFolder,
  targetPath: string,
  newContent: string,
  currentPath: string[] = []
): TemplateFolder {
  return {
    ...folder,
    items: folder.items.map((item) => {
      if ("folderName" in item) {
        return updateFileContentAtPath(item, targetPath, newContent, [
          ...currentPath,
          item.folderName,
        ]);
      }
      const itemFullName = item.fileExtension
        ? `${item.filename}.${item.fileExtension}`
        : item.filename;
      const itemPath = [...currentPath, itemFullName].join("/");
      if (itemPath === targetPath) {
        return { ...item, content: newContent };
      }
      return item;
    }),
  };
}
