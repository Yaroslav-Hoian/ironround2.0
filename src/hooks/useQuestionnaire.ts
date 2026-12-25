import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { forgetQuiz, pendingQuiz, withQuiz } from "@/lib/questionnaire";
import { listQuestionnaires, saveQuestionnaire } from "@/services/api";

/** A client gets only their own row, the trainer gets everyone's (access rules in the database). */
export const useQuestionnaires = () =>
  useQuery({ queryKey: ["questionnaires"], queryFn: listQuestionnaires, retry: 1 });

/** The client's own questionnaire. Quiz answers from the main page are added to it once. */
export function useMyQuestionnaire(userId: string | null) {
  const queryClient = useQueryClient();
  const query = useQuestionnaires();
  const mine = query.data?.find((row) => row.client_id === userId);

  useEffect(() => {
    if (!userId || !query.isSuccess) return;
    const quiz = pendingQuiz();
    if (!quiz) return;
    forgetQuiz();
    saveQuestionnaire(userId, withQuiz(mine?.answers ?? {}, quiz))
      .then(() => queryClient.invalidateQueries({ queryKey: ["questionnaires"] }))
      .catch(() => localStorage.setItem("ironround-quiz", JSON.stringify(quiz)));
  }, [userId, query.isSuccess, mine, queryClient]);

  return { ...query, mine };
}
