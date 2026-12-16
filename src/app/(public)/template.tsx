import { ViewTransition, type ReactNode } from "react";

/**
 * Fondu entre deux pages. Un « template » est recréé à chaque changement de page, contrairement au
 * « layout » : c'est ce qui déclenche l'entrée et la sortie. Les durées sont dans globals.css.
 */
export default function PublicTemplate({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
