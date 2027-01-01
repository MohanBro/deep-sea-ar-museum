// journal.js remembers which creatures the visitor has found.
// The list is saved in this browser only ("localStorage"). Nothing is sent anywhere.

const JOURNAL_KEY = "deep-sea-journal";

// Returns something like { anglerfish: { found: "2027-01-02T10:00:00.000Z", how: "card" } }
function readJournal() {
  try {
    return JSON.parse(localStorage.getItem(JOURNAL_KEY)) || {};
  } catch (error) {
    return {};   // private browsing can block storage, and that is fine
  }
}

// Saves a discovery. "how" is "card" or "explorer". Returns true if it is new.
function recordDiscovery(id, how) {
  const journal = readJournal();
  if (journal[id] && (journal[id].how === "card" || how === "explorer")) { return false; }
  const isNew = !journal[id];
  journal[id] = { found: isNew ? new Date().toISOString() : journal[id].found, how: how };
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
  } catch (error) {
    return false;
  }
  return isNew;
}

function countDiscoveries() {
  const journal = readJournal();
  return EXHIBITS.filter((exhibit) => journal[exhibit.id]).length;
}

function clearJournal() {
  localStorage.removeItem(JOURNAL_KEY);
}
