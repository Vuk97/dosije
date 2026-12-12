(() => {
  'use strict';

  const declarationTypes = new Set(['DECLARED_INCOME', 'DECLARED_SECURITIES']);

  // Build a snapshot after data is loaded or refreshed; rebuild after registry enrichment.
  function build(data, {actorIds = null} = {}) {
    if (!data || !['entities', 'cases', 'relations', 'sources'].every(key => Array.isArray(data[key]))) {
      throw new TypeError('Основни подаци нису учитани.');
    }
    const entities = new Map(data.entities.map(entity => [entity.id, entity]));
    const caseIds = new Set(data.cases.map(item => item.id));
    const sources = new Map(data.sources.map(source => [source.id, source]));
    const metrics = new Map();
    const profiles = new Map((data.assetDeclarations?.profiles || []).map(profile => [profile.entityId, profile]));
    for (const entity of entities.values()) {
      if (actorIds && !actorIds.has(entity.id)) continue;
      const profile = profiles.get(entity.id);
      metrics.set(entity.id, {
        entity, relations: [], declarationRelations: [], caseRelations: [], linkedEntityIds: new Set(), cases: [],
        sourceIds: [...new Set((entity.sourceIds || []).filter(id => sources.has(id)))],
        loadedReports: Array.isArray(profile?.reports) ? profile.reports.length : null,
        registryReportCount: Number.isInteger(entity.registrySummary?.reportCount) ? entity.registrySummary.reportCount : null,
        publicActivity: Array.isArray(data.publicActivity?.records) ? {actor:[], target:[], mentioned:[]} : null,
        corpusMentions: null
      });
    }
    for (const relation of data.relations) {
      const from = metrics.get(relation.from), to = metrics.get(relation.to);
      if ((relation.sourceIds || []).some(id => sources.has(id))) {
        if (from && caseIds.has(relation.to)) from.caseRelations.push(relation);
        if (to && caseIds.has(relation.from)) to.caseRelations.push(relation);
      }
      if ((!from && !to) || !entities.has(relation.from) || !entities.has(relation.to) || relation.from === relation.to || !(relation.sourceIds || []).some(id => sources.has(id))) continue;
      if (declarationTypes.has(relation.metadata?.relationshipType)) {
        from?.declarationRelations.push(relation); to?.declarationRelations.push(relation);
      } else {
        from?.relations.push(relation); to?.relations.push(relation);
        from?.linkedEntityIds.add(relation.to); to?.linkedEntityIds.add(relation.from);
      }
    }
    for (const item of data.cases) {
      for (const id of new Set((item.participants || []).map(participant => participant.id))) {
        metrics.get(id)?.cases.push(item);
      }
    }
    for (const record of data.publicActivity?.records || []) {
      metrics.get(record.actorId)?.publicActivity.actor.push(record);
      for (const id of new Set(record.targetIds || [])) metrics.get(id)?.publicActivity.target.push(record);
      for (const id of new Set(record.mentionedIds || [])) metrics.get(id)?.publicActivity.mentioned.push(record);
    }
    return {
      forActor(id) { return metrics.get(id) || null; },
      relationIncluded(relation) {
        return entities.has(relation.from) && entities.has(relation.to) && relation.from !== relation.to &&
          !declarationTypes.has(relation.metadata?.relationshipType) && (relation.sourceIds || []).some(id => sources.has(id));
      }
    };
  }

  window.DOSIJE_ACTOR_METRICS = Object.freeze({build});
})();
