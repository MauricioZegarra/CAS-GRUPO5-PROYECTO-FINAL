// Appointments and own reminders (RF-29, RF-31)
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { momentText } from "../../domain/describe.ts";
import type { Note, Visit } from "../../domain/journal.ts";
import { nextVisits, noteTime, openNotes, QUESTIONS_MAX, TEXT_MAX } from "../../domain/journal.ts";
import { Body, Button, Card, Field, Heading, Notice, Toggle } from "../components.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";
import { DayPicker, joinDay } from "../wizard/DayPicker.tsx";
import { HourPicker } from "../wizard/HourPicker.tsx";

/** Day and hour of something that has not happened. The hour opens its own control. */
function When({ day, time, onDay, onTime }: { day: number | null; time: string; onDay: (day: number) => void; onTime: (time: string) => void }) {
  const { t } = useUi();
  return (
    <>
      <Heading level={3}>{t.visits.day}</Heading>
      <DayPicker value={day} onChange={onDay} />
      <Heading level={3}>{t.visits.hour}</Heading>
      <HourPicker start={time} onChange={onTime} />
    </>
  );
}

export function VisitsPage() {
  const { state: { journal, now }, t } = useUi();
  const next = nextVisits(journal, now);
  const [adding, setAdding] = useState(false);
  const past = journal.visits.filter((v) => !next.includes(v)).sort((a, b) => b.at - a.at);
  return (
    <Page title={t.visits.title} text={t.visits.text} testID="visits">
      {next.length === 0 && !adding && <Card><Body testID="no-visits">{t.health.visitsNone}</Body></Card>}
      {!adding && next.map((v) => <VisitCard key={v.id} visit={v} />)}
      {adding ? <NewVisit onDone={() => setAdding(false)} /> : <Button title={t.visits.add} kind="primary" icon="plus" big onPress={() => setAdding(true)} testID="add-visit" />}
      {!adding && past.length > 0 && <Card title={t.visits.past}>{past.slice(0, 10).map((v) => <Body key={v.id} muted>{`${momentText(new Date(v.at), now, t)}, ${v.doctor || t.visits.noName}`}</Body>)}</Card>}
    </Page>
  );
}

function NewVisit({ onDone }: { onDone: () => void }) {
  const { session, t } = useUi();
  const [doctor, setDoctor] = useState("");
  const [place, setPlace] = useState("");
  const [day, setDay] = useState<number | null>(null);
  const [time, setTime] = useState("09:00");
  const [bad, setBad] = useState(false);
  const save = () => {
    const at = day === null ? null : joinDay(day, time);
    if (!at || at <= new Date() || !session.addVisit({ at, doctor: doctor.trim(), place: place.trim(), questions: [] })) { setBad(true); return; }
    onDone();
  };
  return (
    <Card testID="new-visit">
      <Field label={t.visits.who} hint={t.visits.whoHint} value={doctor} onChangeText={setDoctor} maxLength={TEXT_MAX} testID="field-doctor" />
      <Field label={t.visits.where} hint={t.visits.whereHint} value={place} onChangeText={setPlace} maxLength={TEXT_MAX} testID="field-place" />
      <When day={day} time={time} onDay={setDay} onTime={setTime} />
      {bad && <Notice tone="error" testID="visit-bad">{t.visits.bad}</Notice>}
      <Button title={t.save} kind="primary" icon="check" big onPress={save} testID="save-visit" />
      <Button title={t.cancel} kind="quiet" onPress={onDone} />
    </Card>
  );
}

/** One appointment with the questions that the person does not want to forget. */
function VisitCard({ visit }: { visit: Visit }) {
  const { session, state: { now }, t } = useUi();
  const s = useStyles(makeStyles);
  const [question, setQuestion] = useState("");
  const name = visit.doctor || t.visits.noName;
  const add = () => { if (question.trim() !== "" && session.changeVisit({ ...visit, questions: [...visit.questions, question.trim()] })) setQuestion(""); };
  return (
    <Card testID="visit">
      <View>
        <Heading>{name}</Heading>
        <Text style={s.when}>{momentText(new Date(visit.at), now, t)}</Text>
        {visit.place !== "" && <Body muted>{visit.place}</Body>}
      </View>
      <Heading level={3}>{t.visits.questions}</Heading>
      {visit.questions.map((q, i) => (
        <View key={q + String(i)} style={s.row}>
          <View style={s.flex}><Body>{q}</Body></View>
          <Button title={t.remove} label={t.health.removeOne(q)} kind="quiet" onPress={() => session.changeVisit({ ...visit, questions: visit.questions.filter((_, j) => j !== i) })} />
        </View>
      ))}
      {visit.questions.length < QUESTIONS_MAX && (
        <>
          <Field label={t.visits.question} showLabel={false} hint={t.visits.question} value={question} onChangeText={setQuestion} onSubmitEditing={add} maxLength={TEXT_MAX} testID="field-question" />
          <Button title={t.visits.addQuestion} icon="plus" onPress={add} disabled={question.trim() === ""} testID="add-question" />
        </>
      )}
      <Button title={t.remove} label={t.health.removeOne(name)} icon="trash" kind="danger" onPress={() => session.removeEntry("visits", visit.id)} testID="remove-visit" />
    </Card>
  );
}

export function NotesPage() {
  const { state: { journal, now }, t } = useUi();
  const [adding, setAdding] = useState(false);
  const notes = openNotes(journal, now);
  return (
    <Page title={t.notes.title} text={t.notes.text} testID="notes">
      {adding ? <NewNote onDone={() => setAdding(false)} /> : (
        <>
          <Card>{notes.length === 0 ? <Body testID="no-notes">{t.notes.none}</Body> : notes.map((n) => <NoteRow key={n.id} note={n} removable />)}</Card>
          <Button title={t.notes.add} kind="primary" icon="plus" big onPress={() => setAdding(true)} testID="add-note" />
        </>
      )}
    </Page>
  );
}

function NewNote({ onDone }: { onDone: () => void }) {
  const { session, t } = useUi();
  const [text, setText] = useState("");
  const [daily, setDaily] = useState(false);
  const [day, setDay] = useState<number | null>(() => new Date().setHours(0, 0, 0, 0));
  const [time, setTime] = useState("17:00");
  const [bad, setBad] = useState(false);
  const save = () => {
    const at = joinDay(daily || day === null ? new Date().setHours(0, 0, 0, 0) : day, time);
    if ((!daily && at <= new Date()) || !session.addNote({ text: text.trim(), at, daily })) { setBad(true); return; }
    onDone();
  };
  return (
    <Card testID="new-note">
      <Field label={t.notes.what} hint={t.notes.whatHint} value={text} onChangeText={setText} maxLength={TEXT_MAX} autoFocus testID="field-note" />
      <Toggle label={t.notes.daily} value={daily} onChange={setDaily} testID="note-daily" />
      {daily ? <><Heading level={3}>{t.visits.hour}</Heading><HourPicker start={time} onChange={setTime} /></> : <When day={day} time={time} onDay={setDay} onTime={setTime} />}
      {bad && <Notice tone="error" testID="note-bad">{t.visits.bad}</Notice>}
      <Button title={t.save} kind="primary" icon="check" big onPress={save} disabled={text.trim() === ""} testID="save-note" />
      <Button title={t.cancel} kind="quiet" onPress={onDone} />
    </Card>
  );
}

/** One reminder with its "done". Also used on the Today screen. */
export function NoteRow({ note, removable = false }: { note: Note; removable?: boolean }) {
  const { session, state: { now }, t } = useUi();
  const s = useStyles(makeStyles);
  const at = new Date(noteTime(note, now));
  return (
    <View style={s.row} testID={`note-${note.text}`}>
      <View style={s.flex}>
        <Text style={s.text}>{note.text}</Text>
        <Body muted small>{note.daily ? `${t.notes.daily}, ${t.clock(at)}` : momentText(at, now, t)}</Body>
      </View>
      <Button title={t.day.done} label={`${t.day.done}: ${note.text}`} icon="check" onPress={() => session.toggleNote(note.id)} testID="note-done" />
      {removable && <Button title={t.remove} label={t.health.removeOne(note.text)} kind="quiet" onPress={() => session.removeEntry("notes", note.id)} testID="remove-note" />}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1, minWidth: 140 },
  when: { fontFamily: FONT.semibold, fontSize: f(18), lineHeight: f(26), color: c.primary },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, minHeight: 56 },
  text: { fontFamily: FONT.bold, fontSize: f(18), lineHeight: f(25), color: c.ink },
});
