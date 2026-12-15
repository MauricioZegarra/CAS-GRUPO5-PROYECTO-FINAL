// The page that is open over the section. One place knows every page.
import React from "react";
import type { Page } from "./nav.tsx";
import { useNav } from "./nav.tsx";
import { NotesPage, VisitsPage } from "./pages/DiaryPages.tsx";
import { MedicinePage } from "./pages/MedicinePage.tsx";
import { MediPage } from "./pages/MediPage.tsx";
import { CardPage, FamilyPage } from "./pages/PeoplePages.tsx";
import { BoxPage, FinderPage } from "./pages/PillPages.tsx";
import { ReadingsPage } from "./pages/ReadingsPage.tsx";
import { ReportPage } from "./pages/ReportPage.tsx";
import { AboutPage, DataPage, HowPage, LookPage, RemindersPage } from "./pages/SettingsPages.tsx";
import { TogetherPage } from "./pages/TogetherPage.tsx";
import { ProgressPage } from "./ProgressScreen.tsx";
import { useUi } from "./settings.tsx";
import { Wizard } from "./wizard/Wizard.tsx";

/** Pages that need no data to open. */
const PLAIN: Record<Exclude<Page["name"], "add" | "edit" | "medicine" | "readings">, React.ComponentType> = {
  together: TogetherPage, medi: MediPage, progress: ProgressPage, visits: VisitsPage, notes: NotesPage, card: CardPage, family: FamilyPage, box: BoxPage,
  finder: FinderPage, report: ReportPage, reminders: RemindersPage, look: LookPage, data: DataPage, how: HowPage, about: AboutPage,
};

export function OpenPage({ page }: { page: Page }) {
  const { state: { data: { medications } } } = useUi();
  const { back, go } = useNav();
  switch (page.name) {
    case "add": return <Wizard draft={page.draft} onClose={(saved) => { if (saved) go("today"); else back(); }} />;
    case "edit": return <Wizard key={page.id} editing={medications.find((m) => m.id === page.id)} onClose={back} />;
    case "medicine": return <MedicinePage id={page.id} />;
    case "readings": return <ReadingsPage key={page.kind} kind={page.kind} />;
    default: { const Plain = PLAIN[page.name]; return <Plain />; }
  }
}
