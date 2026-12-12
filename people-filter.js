(() => {
  'use strict';

  // Party records are evidence of the stated tie, not proof of current membership.
  function partyTie(relation, normalize) {
    if (!Array.isArray(relation.sourceIds) || !relation.sourceIds.length) return null;
    const status = relation.claimClass || (relation.kind === 'attributed' ? 'ALLEGATION' : '');
    if (!['FACT', 'ALLEGATION', 'DISPUTED'].includes(status)) return null;
    const text = normalize(`${relation.label || ''} ${relation.description || ''}`);
    if (/\b(nije|nisu|nikad|nikada|ne pripada|ospor\w*)\b.{0,40}(clan|pripad|stran)/.test(text)) return null;
    const type = relation.metadata?.relationshipType;
    let kind = null;
    const label = normalize(relation.label || '').trim();
    if (type === 'PARTY_MEMBERSHIP' || /\b(pristupio|pristupila|uclanio|uclanila)\b/.test(text) || /\bclan(?:ica)?\s+(?:politicke\s+)?strank\w*/.test(text) || /^(?:clanstvo|clan|clanica)(?: u (?:politickoj )?stranci)?$/.test(label)) kind = 'membership';
    else if (type === 'PARTY_LEADER' || /\b(?:predsednik\w*|predsednic\w*|zamenik\w* predsednika|zamenic\w* predsednika|generaln\w* sekretar\w*|generaln\w* sekretark\w*)\s+(?:politicke\s+)?strank\w*/.test(label)) kind = 'leadership';
    if (!kind) return null;
    return {kind, status, relation};
  }

  function create(data, normalize = value => String(value ?? '').toLowerCase()) {
    const entities = new Map(data.entities.map(entity => [entity.id, entity]));
    const people = data.entities.filter(entity => entity.type === 'person');
    const searchText = new Map(people.map(person => [person.id, normalize(`${person.name || ''} ${person.role || ''} ${person.registrySearchText || ''}`)]));
    const relationsByActor = new Map();
    const tiesByParty = new Map();
    const sourceIds = new Set((data.sources || []).map(source => source.id));

    function addRelation(actorId, personId, relation) {
      if (!relationsByActor.has(actorId)) relationsByActor.set(actorId, new Map());
      const peopleForActor = relationsByActor.get(actorId);
      if (!peopleForActor.has(personId)) peopleForActor.set(personId, []);
      peopleForActor.get(personId).push(relation);
    }

    for (const relation of data.relations) {
      const from = entities.get(relation.from), to = entities.get(relation.to);
      if (!from || !to) continue;
      if (to.type === 'person' && from.id !== to.id) addRelation(from.id, to.id, relation);
      if (from.type === 'person' && from.id !== to.id) addRelation(to.id, from.id, relation);
      const person = from.type === 'person' && to.type === 'party' ? from : to.type === 'person' && from.type === 'party' ? to : null;
      const party = person === from ? to : person === to ? from : null;
      if (!person || !party || !relation.sourceIds?.some(id => sourceIds.has(id))) continue;
      const tie = partyTie(relation, normalize);
      if (!tie) continue;
      if (!tiesByParty.has(party.id)) tiesByParty.set(party.id, new Map());
      const peopleForParty = tiesByParty.get(party.id);
      if (!peopleForParty.has(person.id)) peopleForParty.set(person.id, []);
      peopleForParty.get(person.id).push(tie);
    }

    const parties = [...tiesByParty.keys()].map(id => entities.get(id)).sort((a, b) => a.name.localeCompare(b.name, 'sr'));
    const actors = [...relationsByActor.keys()].map(id => entities.get(id)).sort((a, b) => a.name.localeCompare(b.name, 'sr'));

    return Object.freeze({
      parties,
      actorOptions(query = '', limit = 30) {
        const q = normalize(query).trim();
        if (!q) return [];
        const found = [];
        for (const actor of actors) {
          if (normalize(actor.name || '').includes(q)) found.push(actor);
          if (found.length >= limit) break;
        }
        return found;
      },
      search({query = '', partyId = '', actorId = '', category = 'all'} = {}, matchesCategory = () => true) {
        const q = normalize(query).trim();
        const partyPeople = partyId ? tiesByParty.get(partyId) : null;
        const actorPeople = actorId ? relationsByActor.get(actorId) : null;
        if (partyId && !partyPeople || actorId && !actorPeople) return [];
        return people.filter(person => (!q || searchText.get(person.id).includes(q)) && matchesCategory(person, category) && (!partyPeople || partyPeople.has(person.id)) && (!actorPeople || actorPeople.has(person.id)));
      },
      partyTies(partyId, personId) { return tiesByParty.get(partyId)?.get(personId) || []; },
      actorRelations(actorId, personId) { return relationsByActor.get(actorId)?.get(personId) || []; }
    });
  }

  window.DOSIJE_PEOPLE_FILTER = Object.freeze({create});
})();
