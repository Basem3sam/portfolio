import { isPublicProject } from "../data/site";
import ar from "../lib/dictionaries/ar";
import en from "../lib/dictionaries/en";

export const dictionaryProjects = (locale: "en" | "ar") =>
  (locale === "ar" ? ar : en).work.projects
    .filter((p) => isPublicProject(p.id))
    .map((p) => [p.id, p.name]);
