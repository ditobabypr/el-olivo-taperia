/**
 * Textos de "Mi selección" / "Cuenta de grupo" en los tres idiomas.
 * Variables entre llaves: {name}, {n}, {who}, {pct}…
 */
import type { Lang } from './menu';

export interface CuentaUi {
  startTitle: string; startLead: string;
  startSolo: string; startSoloDesc: string;
  startGroup: string; startGroupDesc: string;
  startBrowse: string;
  resume: string; resumeSolo: string; resumeMeta: string; resumeOr: string;
  restoreFailed: string; storageOff: string;

  setupTitle: string; editTitle: string;
  groupName: string; groupNamePh: string; defaultGroupName: string;
  whoSits: string; personPh: string; addPerson: string; removePerson: string; personNameLabel: string;
  needPeople: string; maxPeople: string; sameName: string;
  goToMenu: string; save: string; cancel: string;

  whoLabel: string; everyone: string; everyoneLong: string; editGroup: string;
  personOne: string; personMany: string;

  tabPeople: string; tabDishes: string; tabTotal: string;
  unassigned: string; unassignedHint: string; nothingYet: string;
  shared: string; split: string; assign: string;
  groupTotal: string; people: string; dishes: string; average: string; averageNote: string;
  newBill: string; toGroup: string;

  assignTitle: string; units: string; whoPays: string; modeEqual: string; modeCustom: string;
  left: string; over: string; exact: string; equalize: string; pickSomeone: string; saveSplit: string;
  removeDish: string; pctLabel: string; lineTotal: string;

  confirmNewTitle: string; confirmNewBody: string; confirmNewYes: string;
  confirmClearTitle: string; confirmClearBody: string; confirmClearYes: string;
  confirmPersonTitle: string; confirmPersonBody: string; confirmPersonYes: string;
  confirmDishTitle: string; confirmDishYes: string;

  addedFor: string; removedFor: string; nowFor: string;
}

export const cuentaUi: Record<Lang, CuentaUi> = {
  es: {
    startTitle: '¿Cómo vais a pedir hoy?',
    startLead: 'Apunta lo que os apetece mientras miráis la carta y sabed siempre cuánto lleváis.',
    startSolo: 'Solo para mí', startSoloDesc: 'Apunta tus platos y ve cuánto llevas.',
    startGroup: 'En grupo', startGroupDesc: 'Añade a tu gente, decid quién toma qué y repartid la cuenta sin líos.',
    startBrowse: 'Solo quiero ver la carta',
    resume: 'Seguir con «{name}»', resumeSolo: 'Seguir con mi selección', resumeMeta: '{n} · {total}', resumeOr: 'o empezar de nuevo',
    restoreFailed: 'No hemos podido recuperar la cuenta anterior de este teléfono.',
    storageOff: 'Este navegador no deja guardar datos: si cierras la carta se perderá lo apuntado.',

    setupTitle: 'Vuestra mesa', editTitle: 'Editar el grupo',
    groupName: 'Nombre del grupo', groupNamePh: 'Cena del sábado', defaultGroupName: 'Nuestra mesa',
    whoSits: '¿Quién se sienta?', personPh: 'Nombre', addPerson: 'Añadir', removePerson: 'Quitar a {name}', personNameLabel: 'Nombre de la persona {n}',
    needPeople: 'Añade al menos a una persona.', maxPeople: 'Máximo {n} personas.', sameName: 'Hay nombres repetidos: añadid una inicial para distinguirlos.',
    goToMenu: 'Ir a la carta', save: 'Guardar', cancel: 'Cancelar',

    whoLabel: 'Apuntando para', everyone: 'Todos', everyoneLong: 'Todo el grupo', editGroup: 'Editar grupo',
    personOne: 'persona', personMany: 'personas',

    tabPeople: 'Por persona', tabDishes: 'Por plato', tabTotal: 'Total',
    unassigned: 'Sin asignar', unassignedHint: 'Toca un plato para decir quién lo paga.', nothingYet: 'Nada todavía',
    shared: 'compartido', split: 'Repartir', assign: '¿Quién lo paga?',
    groupTotal: 'Total de la mesa', people: 'Personas', dishes: 'Platos', average: 'Media por persona', averageNote: 'La media es orientativa; cada uno paga lo suyo.',
    newBill: 'Nueva cuenta', toGroup: 'Dividir en grupo',

    assignTitle: 'Repartir', units: 'Unidades', whoPays: '¿Quién lo paga?', modeEqual: 'A partes iguales', modeCustom: 'Personalizado',
    left: 'Falta {pct}', over: 'Sobra {pct}', exact: 'Suma 100 %', equalize: 'Igualar', pickSomeone: 'Elige al menos a una persona.', saveSplit: 'Guardar',
    removeDish: 'Quitar este plato', pctLabel: 'Porcentaje de {name}', lineTotal: 'Total del plato',

    confirmNewTitle: '¿Empezar una cuenta nueva?', confirmNewBody: 'Se borrará todo lo apuntado en este teléfono.', confirmNewYes: 'Sí, empezar de nuevo',
    confirmClearTitle: '¿Vaciar tu selección?', confirmClearBody: 'Se quitarán todos los platos apuntados.', confirmClearYes: 'Sí, vaciar',
    confirmPersonTitle: '¿Quitar a {name}?', confirmPersonBody: 'Lo que pidió solo para sí quedará sin asignar y lo compartido se repartirá entre el resto.', confirmPersonYes: 'Quitar',
    confirmDishTitle: '¿Quitar {name}?', confirmDishYes: 'Quitar',

    addedFor: '{name} para {who}. Llevas {n}.', removedFor: '{name} quitado de {who}. Llevas {n}.', nowFor: 'Apuntando para {who}.',
  },
  en: {
    startTitle: 'How are you ordering today?',
    startLead: 'Note what you fancy while you browse the menu and always know how much you are at.',
    startSolo: 'Just for me', startSoloDesc: 'Note your dishes and see your running total.',
    startGroup: 'As a group', startGroupDesc: 'Add your people, choose who has what and split the bill without fuss.',
    startBrowse: 'I just want to see the menu',
    resume: 'Continue “{name}”', resumeSolo: 'Continue my selection', resumeMeta: '{n} · {total}', resumeOr: 'or start again',
    restoreFailed: 'We could not recover the previous bill on this phone.',
    storageOff: 'This browser does not allow saving: if you close the menu, your notes will be lost.',

    setupTitle: 'Your table', editTitle: 'Edit the group',
    groupName: 'Group name', groupNamePh: 'Saturday dinner', defaultGroupName: 'Our table',
    whoSits: 'Who is at the table?', personPh: 'Name', addPerson: 'Add', removePerson: 'Remove {name}', personNameLabel: 'Name of person {n}',
    needPeople: 'Add at least one person.', maxPeople: 'Maximum {n} people.', sameName: 'Some names are repeated: add an initial to tell them apart.',
    goToMenu: 'Go to the menu', save: 'Save', cancel: 'Cancel',

    whoLabel: 'Noting for', everyone: 'Everyone', everyoneLong: 'The whole group', editGroup: 'Edit group',
    personOne: 'person', personMany: 'people',

    tabPeople: 'By person', tabDishes: 'By dish', tabTotal: 'Total',
    unassigned: 'Not assigned', unassignedHint: 'Tap a dish to say who pays for it.', nothingYet: 'Nothing yet',
    shared: 'shared', split: 'Split', assign: 'Who pays?',
    groupTotal: 'Table total', people: 'People', dishes: 'Dishes', average: 'Average per person', averageNote: 'The average is a guide; everyone pays for their own.',
    newBill: 'New bill', toGroup: 'Split as a group',

    assignTitle: 'Split', units: 'Units', whoPays: 'Who pays?', modeEqual: 'Equally', modeCustom: 'Custom',
    left: '{pct} left', over: '{pct} too much', exact: 'Adds up to 100 %', equalize: 'Even out', pickSomeone: 'Choose at least one person.', saveSplit: 'Save',
    removeDish: 'Remove this dish', pctLabel: 'Percentage for {name}', lineTotal: 'Dish total',

    confirmNewTitle: 'Start a new bill?', confirmNewBody: 'Everything noted on this phone will be deleted.', confirmNewYes: 'Yes, start again',
    confirmClearTitle: 'Clear your selection?', confirmClearBody: 'All noted dishes will be removed.', confirmClearYes: 'Yes, clear',
    confirmPersonTitle: 'Remove {name}?', confirmPersonBody: 'What they ordered just for themselves will be left unassigned and shared dishes will be split among the rest.', confirmPersonYes: 'Remove',
    confirmDishTitle: 'Remove {name}?', confirmDishYes: 'Remove',

    addedFor: '{name} for {who}. You have {n}.', removedFor: '{name} removed from {who}. You have {n}.', nowFor: 'Noting for {who}.',
  },
  de: {
    startTitle: 'Wie bestellt ihr heute?',
    startLead: 'Notiert beim Stöbern, worauf ihr Lust habt, und wisst immer, wie viel es ist.',
    startSolo: 'Nur für mich', startSoloDesc: 'Notieren Sie Ihre Gerichte und sehen Sie die Zwischensumme.',
    startGroup: 'Als Gruppe', startGroupDesc: 'Fügt eure Leute hinzu, legt fest, wer was nimmt, und teilt die Rechnung ganz einfach.',
    startBrowse: 'Ich möchte nur die Karte ansehen',
    resume: '„{name}“ fortsetzen', resumeSolo: 'Meine Auswahl fortsetzen', resumeMeta: '{n} · {total}', resumeOr: 'oder neu beginnen',
    restoreFailed: 'Die vorherige Rechnung auf diesem Handy konnte nicht wiederhergestellt werden.',
    storageOff: 'Dieser Browser erlaubt kein Speichern: Wenn Sie die Karte schließen, geht die Liste verloren.',

    setupTitle: 'Euer Tisch', editTitle: 'Gruppe bearbeiten',
    groupName: 'Name der Gruppe', groupNamePh: 'Abendessen am Samstag', defaultGroupName: 'Unser Tisch',
    whoSits: 'Wer sitzt am Tisch?', personPh: 'Name', addPerson: 'Hinzufügen', removePerson: '{name} entfernen', personNameLabel: 'Name von Person {n}',
    needPeople: 'Fügt mindestens eine Person hinzu.', maxPeople: 'Höchstens {n} Personen.', sameName: 'Einige Namen sind doppelt: Fügt eine Initiale hinzu.',
    goToMenu: 'Zur Speisekarte', save: 'Speichern', cancel: 'Abbrechen',

    whoLabel: 'Notieren für', everyone: 'Alle', everyoneLong: 'Die ganze Gruppe', editGroup: 'Gruppe bearbeiten',
    personOne: 'Person', personMany: 'Personen',

    tabPeople: 'Pro Person', tabDishes: 'Pro Gericht', tabTotal: 'Summe',
    unassigned: 'Nicht zugeordnet', unassignedHint: 'Tippen Sie auf ein Gericht, um festzulegen, wer zahlt.', nothingYet: 'Noch nichts',
    shared: 'geteilt', split: 'Aufteilen', assign: 'Wer zahlt?',
    groupTotal: 'Summe des Tisches', people: 'Personen', dishes: 'Gerichte', average: 'Durchschnitt pro Person', averageNote: 'Der Durchschnitt ist nur ein Richtwert; jeder zahlt seinen Teil.',
    newBill: 'Neue Rechnung', toGroup: 'Als Gruppe teilen',

    assignTitle: 'Aufteilen', units: 'Stück', whoPays: 'Wer zahlt?', modeEqual: 'Zu gleichen Teilen', modeCustom: 'Individuell',
    left: 'Es fehlen {pct}', over: '{pct} zu viel', exact: 'Ergibt 100 %', equalize: 'Gleich verteilen', pickSomeone: 'Wählen Sie mindestens eine Person.', saveSplit: 'Speichern',
    removeDish: 'Dieses Gericht entfernen', pctLabel: 'Anteil von {name}', lineTotal: 'Summe des Gerichts',

    confirmNewTitle: 'Neue Rechnung beginnen?', confirmNewBody: 'Alles, was auf diesem Handy notiert ist, wird gelöscht.', confirmNewYes: 'Ja, neu beginnen',
    confirmClearTitle: 'Auswahl leeren?', confirmClearBody: 'Alle notierten Gerichte werden entfernt.', confirmClearYes: 'Ja, leeren',
    confirmPersonTitle: '{name} entfernen?', confirmPersonBody: 'Was nur für diese Person bestellt wurde, bleibt ohne Zuordnung; Geteiltes wird auf die anderen verteilt.', confirmPersonYes: 'Entfernen',
    confirmDishTitle: '{name} entfernen?', confirmDishYes: 'Entfernen',

    addedFor: '{name} für {who}. Insgesamt {n}.', removedFor: '{name} von {who} entfernt. Insgesamt {n}.', nowFor: 'Notieren für {who}.',
  },
};
