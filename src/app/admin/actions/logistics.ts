"use server";

import { runAdmin, type ActionState } from "@/lib/admin-action";
import { idSchema, inspectionSchema, issueSchema, linenSchema, logisticsSchema, taskSchema } from "@/lib/validation/admin";
import { parseOrThrow } from "@/lib/validation/common";
import { addInspection, addIssue, addTemplateTask, removeTemplateTask, resolveIssue, saveLinen, toggleTask, updateLogistics } from "@/services/logistics";

const read = (form: FormData) => Object.fromEntries(form);

export async function saveLogistics(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await updateLogistics(parseOrThrow(logisticsSchema, read(form)));
    return "Informations du séjour enregistrées.";
  });
}
export async function setTaskDone(id: string, done: boolean) {
  return runAdmin(async () => {
    await toggleTask(String(id), done === true);
    return "Enregistré.";
  });
}
export async function createTemplateTask(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await addTemplateTask(parseOrThrow(taskSchema, read(form)).label);
    return "Tâche ajoutée. Elle figurera dans les prochains séjours confirmés.";
  });
}
export async function deleteTemplateTask(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await removeTemplateTask(parseOrThrow(idSchema, read(form)).id);
    return "Tâche retirée.";
  });
}
export async function updateLinen(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await saveLinen(parseOrThrow(linenSchema, read(form)));
    return "Stock enregistré.";
  });
}
export async function createIssue(_: ActionState, form: FormData) {
  return runAdmin(async () => {
    await addIssue(parseOrThrow(issueSchema, read(form)));
    return "Problème signalé.";
  });
}
export async function closeIssue(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await resolveIssue(parseOrThrow(idSchema, read(form)).id, user.id);
    return "Problème marqué comme réglé.";
  });
}
export async function createInspection(_: ActionState, form: FormData) {
  return runAdmin(async (user) => {
    await addInspection(parseOrThrow(inspectionSchema, read(form)), user.id);
    return "État des lieux enregistré.";
  });
}
