"""Build the unified ownership ledger from the pinned predecessor evidence."""
import argparse
import collections
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs/building-pool"
OUTPUT = DOCS / "unified/ownership-ledger.json"
BIOMES = ("temperate", "desert", "snow", "enchanted-forest", "mountain")
SIZES = ("small", "medium", "large")
FORMATS = {
    "roadmap-1a": ("r1", 3), "roadmap-1b": ("r1", 3),
    "roadmap-2a": ("r2", 2), "roadmap-2b": ("r2", 2),
    "roadmap-3a": ("r3a", 1), "roadmap-3b": ("r3", 1),
    "roadmap-4a": ("r4", 2), "roadmap-4b": ("r4", 2),
}
BASE_LEDGERS = (
    "session17-ownership-final.json", "ownership-ledger.json", "OWNERSHIP_LEDGER.json",
    "OWNERSHIP_LEDGER.json", "session01-ownership.json", "ownership-ledger.json",
    "session18-ownership-verified.json", "S18_OWNERSHIP_FINAL.json",
)
PARTITION_SIZES = (380, 379, 380, 379, 384, 384, 372, 372)
PUBLISHED_COUNTS = (351, 325, 330, 351, 366, 362, 344, 341)
# The S16/S17 snapshots for these builders define their current sets by
# enumerating their unresolved tuples. Earlier files supply row-level evidence.
OPEN_SET_FILES = {4: "SESSION16_LEDGER_DELTA.json", 5: "session17-ownership-originals.json"}
UNRESOLVED = {"unreconciled", "preliminary-vacancy", "protected-reservation",
              "contested-historical-allocation", "protected-master-S58-reservation",
              "protected-historical-temple-reservation"}


def read(path):
    return json.loads(path.read_text())


def verify_physical_repair(record, key, canonical_id):
    source = record["sourcePath"]
    if (record["slot"] != key or record["canonicalId"] != canonical_id
            or not source.startswith("src/building-pool/unified/")):
        raise ValueError(f"Physical repair identity differs at {key}")
    body = (ROOT / source).read_bytes()
    blob = hashlib.sha1(f"blob {len(body)}\0".encode() + body).hexdigest()
    native = read(DOCS / "unified" / record["nativeEvidence"])
    visual = read(DOCS / "unified" / record["visualEvidence"])
    previous_version = None
    if "nativeSuccessor" in native:
        replay = native["nativeSuccessor"]
    else:
        reports = [report for report in native["rows"] if report["canonicalId"] == canonical_id]
        if len(reports) != 1 or reports[0]["version"] != record["version"]:
            raise ValueError(f"Physical repair native identity differs at {key}")
        replay = reports[0]["replay"]
        previous_version = reports[0].get("predecessorVersion")
    if (blob != record["sourceBlob"] or replay["version"] != record["version"]
            or visual["sourceBlob"] != blob or visual["version"] != record["version"]):
        raise ValueError(f"Physical repair evidence differs at {key}")
    return previous_version


def key_for(row):
    if "logicalKey" in row:
        return row["logicalKey"]
    return "/".join(str(row[field]) for field in ("lane", "category", "biome", "size", "variant"))


def alias_for(row):
    return next((row[field] for field in ("canonicalId", "authenticatedCanonicalId", "id")
                 if row.get(field)), None)


def generated_id(key):
    lane, category, biome, size, variant = key.split("/")
    prefix, digits = FORMATS[lane]
    return ":".join((prefix, category, biome, size, variant.zfill(digits)))


def rows_in(record):
    if "slots" in record:
        return [dict(zip(record["columns"], slot, strict=True)) for slot in record["slots"]]
    return record["rows"]


def update_records(builder, directory, slots, by_tuple):
    if builder not in (3, 4, 5):
        return
    for path in sorted(directory.glob("*.json")):
        if path.name == BASE_LEDGERS[builder - 1]:
            continue
        if builder == 4 and not ("LEDGER_DELTA" in path.name or "OCCUPANCY" in path.name
                                 or "COMMERCE" in path.name):
            continue
        payload = read(path)
        if not isinstance(payload, dict):
            continue
        field = "updates" if builder == 5 else "rows"
        for index, row in enumerate(payload.get(field, [])):
            if not isinstance(row, dict) or not (alias := alias_for(row)):
                continue
            key = by_tuple.get(tuple_from_id(alias))
            if key not in slots:
                continue
            status = row.get("status", row.get("classification"))
            if builder == 3 and (row.get("owner") != 3 or not status):
                continue
            slots[key].append((row, evidence(path, field, index)))


def evidence(path, field, index=None):
    reference = [path.relative_to(DOCS).as_posix(), field]
    if index is not None:
        reference.append(index)
    return reference


def tuple_from_id(identifier):
    fields = identifier.split(":")
    if len(fields) != 5 or not fields[4].isdigit():
        return None
    return (*fields[1:4], int(fields[4]))


def row_status(row):
    return row.get("status", row.get("classification"))


def source_from(row, source_paths):
    for source in (row.get("originalSource"), row.get("original"), row.get("source")):
        if isinstance(source, dict):
            relative_path = source.get("path")
            if relative_path and relative_path.startswith("src/building-pool/"):
                return [relative_path, source.get("blob"), source.get("head", source.get("ref"))]
    for field in ("sourcePath", "path", "source"):
        relative_path = row.get(field)
        if isinstance(relative_path, str) and relative_path.startswith("src/building-pool/"):
            return [relative_path, row.get("sourceBlob", row.get("blob")),
                    row.get("sourceRef", row.get("sourceHead", row.get("ref")))]
    blob = row.get("sourceBlob", row.get("blob"))
    if blob in source_paths:
        return [source_paths[blob], blob, row.get("sourceRef", row.get("sourceHead", row.get("ref")))]
    return None


def attach_witnessed_source(row, record, manifest_blobs, scope):
    path, blob = record["sourcePath"], record["sourceBlob"]
    if row[3] not in ("source-reported", "provisional") or manifest_blobs.get(path) != blob:
        raise ValueError(f"Incorrect {scope} source pin at {row[0]}")
    if row[5]:
        evidence_path = record.get("evidencePath", path)
        evidence_blob = record.get("evidenceBlob", blob)
        if row[5][0] != evidence_path or (row[5][1] and row[5][1] != evidence_blob):
            raise ValueError(f"{scope} binding would replace the inherited source at {row[0]}")
        if evidence_path == path:
            return
    witness = record["sourceWitness"]
    if manifest_blobs.get(witness["path"]) != witness["blob"]:
        raise ValueError(f"Missing {scope} source witness at {row[0]}")
    if not row[5]:
        row[5] = [path, blob, record["sourceRef"]]


def make_ledger():
    roster = read(DOCS / "EIGHT_LANE_ROSTER.json")["lanes"]
    manifest = read(DOCS / "unified/inherited-source-manifest.json")
    expected = set()
    quotas = {record["lane"]: record["planned"] for record in roster}
    for record in roster:
        for category, count in record["categories"].items():
            variants, remainder = divmod(count, len(BIOMES) * len(SIZES))
            if remainder:
                raise ValueError(f"Invalid roster count for {category}")
            for biome in BIOMES:
                for size in SIZES:
                    for variant in range(1, variants + 1):
                        expected.add(f'{record["lane"]}/{category}/{biome}/{size}/{variant}')
    by_tuple = {}
    for key in expected:
        identity = tuple_from_id(generated_id(key))
        if identity in by_tuple:
            raise ValueError(f"Ambiguous source tuple {identity}")
        by_tuple[identity] = key

    paths_by_blob = collections.defaultdict(set)
    for path, blob, _ in manifest["files"]:
        if path.startswith("src/building-pool/") and path.endswith(".mjs"):
            paths_by_blob[blob].add(path)
    source_paths = {blob: next(iter(paths)) for blob, paths in paths_by_blob.items() if len(paths) == 1}
    output = {}
    for builder, basename in enumerate(BASE_LEDGERS, 1):
        directory = DOCS / f"builder-{builder}"
        base = directory / basename
        payload = read(base)
        slots = {key_for(row): [(row, evidence(base, "slots" if "slots" in payload else "rows", index))]
                 for index, row in enumerate(rows_in(payload))}
        if len(slots) != PARTITION_SIZES[builder - 1]:
            raise ValueError(f"Unexpected partition size for Builder {builder}")
        update_records(builder, directory, slots, by_tuple)

        open_record = None
        open_keys = set()
        if builder in OPEN_SET_FILES:
            path = directory / OPEN_SET_FILES[builder]
            current = read(path)
            if builder == 4:
                open_keys = {key.replace(":", "/") for key in current["remaining"]}
                open_record = evidence(path, "remaining")
            else:
                open_keys = {by_tuple[tuple_from_id(row["canonicalId"])] for row in current["unresolved1A"]}
                open_keys.update(key_for(row) for row in current["unresolved1B"])
                open_record = evidence(path, "unresolved1A/unresolved1B")
            if not open_keys <= slots.keys():
                raise ValueError(f"Invalid unresolved set for Builder {builder}: {open_keys - slots.keys()}")

        count = 0
        for key, records in slots.items():
            if key not in expected or key in output:
                raise ValueError(f"Invalid or overlapping allocation {key}")
            row, pointer = next(((r, p) for r, p in reversed(records) if row_status(r)), records[0])
            status = row_status(row)
            classified = status != "unreconciled"
            if open_record:
                classified = key not in open_keys
            ids = dict.fromkeys(alias_for(r) for r, _ in records if alias_for(r))
            for identifier in ids:
                if by_tuple.get(tuple_from_id(identifier)) != key:
                    raise ValueError(f"Mismatched source identifier {identifier} at {key}")
            # Prefer the current published literal. Stable roster IDs fill slots
            # for which the predecessor ledger has no source literal.
            identifier = alias_for(row) or next(iter(ids), generated_id(key))
            source = next((source_record for r, _ in reversed(records)
                           if (source_record := source_from(r, source_paths))), None)
            if classified and status not in UNRESOLVED:
                disposition = "provisional" if "provisional" in status else "source-reported"
            elif classified and builder in OPEN_SET_FILES and status in (None, "unreconciled"):
                disposition = "source-reported"
                pointer = open_record
            else:
                disposition = {
                    "protected-reservation": "reserved",
                    "protected-master-S58-reservation": "reserved",
                    "protected-historical-temple-reservation": "reserved",
                    "contested-historical-allocation": "contested",
                    "preliminary-vacancy": "quarantined",
                }.get(status, "unresolved")
            reservation = row.get("reservation")
            if status == "protected-historical-temple-reservation":
                fence = row["historicalFence"]
                if fence["id"] != identifier or fence["state"] != "exclusively-reserved" or fence["file"]:
                    raise ValueError(f"Invalid historical temple reservation at {key}")
                reservation = read(DOCS / pointer[0])["fence"]["religionReceipt"]
            if isinstance(reservation, str) and reservation.isdigit():
                reservation = int(reservation)
            master = manifest["masterBuilderSession58"]
            if identifier in master["reservedCanonicalIds"]:
                if disposition not in {"unresolved", "reserved"}:
                    raise ValueError(f"Master S58 reservation overlaps source claim {key}")
                disposition = "reserved"
                reservation = master["reservation"]
            if disposition in {"unresolved", "reserved", "quarantined", "contested"}:
                source = None
            count += classified
            output[key] = [key, identifier, builder, disposition, pointer, source,
                           [i for i in ids if i != identifier], reservation, classified]
        if count != PUBLISHED_COUNTS[builder - 1]:
            raise ValueError(f"Builder {builder}: {count} classifications, expected {PUBLISHED_COUNTS[builder-1]}")

    if expected != output.keys():
        raise ValueError(f"Missing allocated slots: {sorted(expected - output.keys())}")
    assigned = collections.Counter(row[0].split("/")[0] for row in output.values())
    if assigned != quotas or len({row[1] for row in output.values()}) != len(output):
        raise ValueError("Allocation quotas or canonical ID uniqueness changed")
    recoveries = sorted((DOCS / "unified").glob("recovered-*.json"))
    manifest_blobs = {path: blob for path, blob, _ in manifest["files"]}
    for path in recoveries:
        recovery = read(path)
        if recovery.get("schema") != "mythwrought.unified-source-recovery.v1":
            raise ValueError(f"Unknown source recovery schema in {path}")
        for index, record in enumerate(recovery["rows"]):
            key = record["slot"]
            row = output[key]
            resolved_conflict = (row[3] == "contested" and row[4][1] == "ambiguous"
                                 and record.get("supersedesConflict") and recovery.get("lineage"))
            if row[1] != record["canonicalId"] or (row[3] != "unresolved" and not resolved_conflict):
                raise ValueError(f"Conflicting source recovery for {key}")
            if not record["placements"] or manifest_blobs.get(record["sourcePath"]) != record["sourceBlob"]:
                raise ValueError(f"Missing recovered geometry source for {key}")
            row[3] = "provisional"
            row[4] = evidence(path, "rows", index)
            row[5] = [record["sourcePath"], record["sourceBlob"], record["sourceRef"]]
        for index, conflict in enumerate(recovery.get("ambiguous", [])):
            key = by_tuple[tuple_from_id(conflict["id"])]
            row = output[key]
            if row[1] != conflict["id"] or row[3] != "unresolved":
                raise ValueError(f"Conflicting source recovery evidence for {key}")
            row[3] = "contested"
            row[4] = evidence(path, "ambiguous", index)
    hearth_path = DOCS / "unified/bound-roadmap-1a.json"
    if hearth_path.exists():
        hearths = read(hearth_path)
        if hearths.get("schema") != "mythwrought.unified-roadmap-1a-sources.v1":
            raise ValueError("Unknown hearth source binding schema")
        slots = set()
        for index, record in enumerate(hearths["rows"]):
            key = record["slot"]
            row = output[key]
            path, blob = record["sourcePath"], record["sourceBlob"]
            if (key in slots or not key.startswith("roadmap-1a/") or row[1] != record["canonicalId"]
                    or manifest_blobs.get(path) != blob):
                raise ValueError(f"Incorrect hearth source pin at {key}")
            slots.add(key)
            recovery = record.get("historicalRecovery")
            if recovery:
                if (row[3] != "unresolved" or row[5] or row[7] or
                        manifest_blobs.get(recovery["path"]) != recovery["blob"]):
                    raise ValueError(f"Hearth recovery overlaps a protected slot at {key}")
                row[3] = "provisional"
                row[4] = evidence(hearth_path, "rows", index)
                row[5] = [path, blob, record["sourceRef"]]
            elif row[3] not in ("source-reported", "provisional"):
                raise ValueError(f"Hearth binding overlaps an open slot at {key}")
            elif row[5]:
                if row[5][0] != path or (row[5][1] and row[5][1] != blob):
                    raise ValueError(f"Hearth binding would replace the inherited source at {key}")
            elif row[3] == "source-reported":
                row[5] = [path, blob, record["sourceRef"]]
            else:
                raise ValueError(f"Hearth binding requires a confirmed historical source claim at {key}")
        for record in hearths["unchanged"]:
            key = record["slot"]
            if key in slots or not key.startswith("roadmap-1a/") or output[key][1] != record["canonicalId"]:
                raise ValueError(f"Hearth binding overlaps the retained slot at {key}")
            slots.add(key)
        if slots != {key for key in output if key.startswith("roadmap-1a/")}:
            raise ValueError("Incomplete hearth source coverage")
    service_path = DOCS / "unified/bound-roadmap-1b.json"
    if service_path.exists():
        services = read(service_path)
        if services.get("schema") != "mythwrought.unified-roadmap-1b-sources.v1":
            raise ValueError("Unknown regional-service source binding schema")
        service_slots = {key for key in output if key.startswith("roadmap-1b/")}
        records = services["rows"] + services["unbound"] + services["unchanged"]
        if len(records) != len(service_slots) or {record["slot"] for record in records} != service_slots:
            raise ValueError("Incomplete or overlapping regional-service source coverage")
        for record in records:
            row = output[record["slot"]]
            if row[1] != record["canonicalId"] or row[3] != record.get("disposition", row[3]):
                raise ValueError(f"Regional-service record differs from the ledger at {row[0]}")
        for record in services["rows"]:
            row = output[record["slot"]]
            path, blob = record["sourcePath"], record["sourceBlob"]
            if row[3] not in ("source-reported", "provisional") or manifest_blobs.get(path) != blob:
                raise ValueError(f"Incorrect regional-service source pin at {row[0]}")
            if row[5]:
                if row[5][0] != path or (row[5][1] and row[5][1] != blob):
                    raise ValueError(f"Regional-service binding would replace the inherited source at {row[0]}")
            else:
                witness = record["historicalEvidence"]
                if row[3] != "source-reported" or manifest_blobs.get(witness["path"]) != witness["blob"]:
                    raise ValueError(f"Regional-service binding requires a frozen source claim at {row[0]}")
                row[5] = [path, blob, record["sourceRef"]]
    service_successor_path = DOCS / "unified/bound-roadmap-1b-successors.json"
    if service_successor_path.exists():
        lineage = read(service_successor_path)
        if not service_path.exists() or lineage.get("schema") != "mythwrought.unified-roadmap-1b-successors.v1":
            raise ValueError("Unknown regional-service lineage schema")
        held = {record["slot"]: record["canonicalId"] for record in services["unbound"]}
        if len(lineage["rows"]) != len(held) or {r["slot"]: r["canonicalId"] for r in lineage["rows"]} != held:
            raise ValueError("Incomplete or overlapping regional-service lineage")
        for record in lineage["rows"]:
            attach_witnessed_source(output[record["slot"]], record, manifest_blobs, "regional-service lineage")
    commerce_path = DOCS / "unified/bound-roadmap-2a.json"
    if commerce_path.exists():
        commerce = read(commerce_path)
        if commerce.get("schema") != "mythwrought.unified-roadmap-2a-sources.v1":
            raise ValueError("Unknown commerce source binding schema")
        identities = commerce["rows"] + commerce["alternateSources"]
        commerce_slots = {key for key in output if key.startswith("roadmap-2a/")}
        if len(identities) != len(commerce_slots) or {r["slot"] for r in identities} != commerce_slots:
            raise ValueError("Incomplete or duplicate protected commerce source slots")
        for record in commerce["rows"]:
            key = record["slot"]
            row = output[key]
            path = record["sourcePath"]
            blob = record["sourceBlob"]
            if row[1] != record["canonicalId"] or manifest_blobs.get(path) != blob:
                raise ValueError(f"Incorrect commerce source pin at {key}")
            if row[5]:
                if row[5][0] != path or (row[5][1] and row[5][1] != blob):
                    raise ValueError(f"Commerce binding would replace the inherited source at {key}")
            elif row[3] == "source-reported":
                row[5] = [path, blob, record["sourceRef"]]
            else:
                raise ValueError(f"Commerce binding requires an existing confirmed source claim at {key}")
    successors_path = DOCS / "unified/bound-roadmap-2a-successors.json"
    if successors_path.exists():
        successors = read(successors_path)
        if not commerce_path.exists() or successors.get("schema") != "mythwrought.unified-roadmap-2a-successors.v1":
            raise ValueError("Unknown commerce successor binding schema")
        alternate_slots = {record["slot"] for record in commerce["alternateSources"]}
        successor_records = successors["rows"] + successors["pending"]
        if len(successor_records) != len(alternate_slots) or {r["slot"] for r in successor_records} != alternate_slots:
            raise ValueError("Incomplete or overlapping commerce successor source coverage")
        for record in successor_records:
            if output[record["slot"]][1] != record["canonicalId"]:
                raise ValueError(f"Commerce successor conflicts at {record['slot']}")
        for record in successors["rows"]:
            attach_witnessed_source(output[record["slot"]], record, manifest_blobs, "commerce successor")
    trade_culture_path = DOCS / "unified/bound-roadmap-2b.json"
    if trade_culture_path.exists():
        trades = read(trade_culture_path)
        if trades.get("schema") != "mythwrought.unified-roadmap-2b-sources.v1":
            raise ValueError("Unknown trade and culture source binding schema")
        slots = {key for key in output if key.startswith("roadmap-2b/")}
        records = trades["rows"] + trades["pending"] + trades["retained"]
        if len(records) != len(slots) or {record["slot"] for record in records} != slots:
            raise ValueError("Incomplete or overlapping trade and culture source coverage")
        for record in records:
            row = output[record["slot"]]
            if row[1] != record["canonicalId"] or row[3] != record.get("disposition", row[3]):
                raise ValueError(f"Trade and culture binding conflicts at {row[0]}")
        for record in trades["rows"]:
            attach_witnessed_source(output[record["slot"]], record, manifest_blobs, "trade and culture")
    fortification_path = DOCS / "unified/bound-roadmap-3b.json"
    if fortification_path.exists():
        fortification = read(fortification_path)
        if fortification.get("schema") != "mythwrought.unified-roadmap-3b-sources.v1":
            raise ValueError("Unknown fortification source binding schema")
        slots = set()
        for record in fortification["rows"]:
            key = record["slot"]
            row = output[key]
            path, blob = record["sourcePath"], record["sourceBlob"]
            if (key in slots or not key.startswith("roadmap-3b/") or row[1] != record["canonicalId"]
                    or row[3] not in ("source-reported", "provisional") or manifest_blobs.get(path) != blob):
                raise ValueError(f"Incorrect fortification source pin at {key}")
            slots.add(key)
            if row[5]:
                evidence_path = record.get("evidencePath", path)
                evidence_blob = record.get("evidenceBlob", blob)
                if row[5][0] != evidence_path or (row[5][1] and row[5][1] != evidence_blob):
                    raise ValueError(f"Fortification binding would replace the inherited source at {key}")
                if evidence_path != path:
                    witness = record["sourceWitness"]
                    if manifest_blobs.get(witness["path"]) != witness["blob"]:
                        raise ValueError(f"Missing fortification producer witness at {key}")
            elif row[3] == "source-reported":
                row[5] = [path, blob, record["sourceRef"]]
            else:
                raise ValueError(f"Fortification binding requires a confirmed historical source claim at {key}")
        for record in fortification["open"]:
            key = record["slot"]
            row = output[key]
            if (key in slots or not key.startswith("roadmap-3b/") or row[1] != record["canonicalId"]
                    or row[3] != record["disposition"] or row[3] not in ("reserved", "unresolved")):
                raise ValueError(f"Fortification binding overlaps an open slot at {key}")
            slots.add(key)
        if slots != {key for key in output if key.startswith("roadmap-3b/")}:
            raise ValueError("Incomplete fortification source coverage")
    institution_path = DOCS / "unified/bound-roadmap-4b.json"
    if institution_path.exists():
        institutions = read(institution_path)
        if institutions.get("schema") != "mythwrought.unified-roadmap-4b-sources.v1":
            raise ValueError("Unknown institution source binding schema")
        slots = set()
        for record in institutions["rows"]:
            key = record["slot"]
            row = output[key]
            path = record["sourcePath"]
            blob = record["sourceBlob"]
            if (key in slots or not key.startswith("roadmap-4b/") or
                    row[1] != record["canonicalId"] or manifest_blobs.get(path) != blob):
                raise ValueError(f"Incorrect institution source pin at {key}")
            slots.add(key)
            if row[5]:
                evidence_path = record.get("evidencePath", path)
                evidence_blob = record.get("evidenceBlob", blob)
                if (row[5][0] != evidence_path or (row[5][1] and row[5][1] != evidence_blob)
                        or evidence_path != path and not evidence_path.endswith("/manifest.json")):
                    raise ValueError(f"Institution binding would replace the inherited source at {key}")
            elif row[3] == "source-reported":
                row[5] = [path, blob, record["sourceRef"]]
            else:
                raise ValueError(f"Institution binding requires a confirmed historical source claim at {key}")
    resolution_path = DOCS / "unified/ownership-resolution-7379570370.json"
    resolution = read(resolution_path)
    if (resolution["schema"] != "mythwrought.unified-ownership-resolution.v1"
            or resolution["successor"] != "Business Codex"
            or resolution["decision"] != "https://github.com/hdog960/Mythwrought/issues/507#issuecomment-7379570370"
            or resolution["reservation"] != 7379570370):
        raise ValueError("Unexpected ownership resolution")
    for index, release in enumerate(resolution["rows"]):
        row = output[release["slot"]]
        if (row[1:5] != [release["canonicalId"], release["predecessorPartition"],
                         release["previousDisposition"], release["historicalEvidence"]]
                or row[3] not in {"reserved", "contested", "quarantined"} or row[5]
                or row[7] != release["historicalReservation"]):
            raise ValueError(f"Ownership resolution conflicts with predecessor evidence at {row[0]}")
        row[3] = "unresolved"
        row[4] = evidence(resolution_path, "rows", index)
        row[7] = resolution["reservation"]
    for path in sorted((DOCS / "unified").glob("authored-*.json")):
        document = read(path)
        if document.get("schema") != "mythwrought.unified-original-authoring.v1":
            raise ValueError(f"Unknown authoring schema in {path}")
        for index, record in enumerate(document["rows"]):
            key = record["slot"]
            row = output[key]
            if row[1] != record["canonicalId"] or row[3] != "unresolved":
                raise ValueError(f"Authoring claim overlaps a protected slot {key}")
            relative_source = record["sourcePath"]
            if not relative_source.startswith("src/building-pool/unified/"):
                raise ValueError(f"Original authoring outside the unified branch scope: {relative_source}")
            body = (ROOT / relative_source).read_bytes()
            blob = hashlib.sha1(f"blob {len(body)}\0".encode() + body).hexdigest()
            if not record["placements"] or blob != record["sourceBlob"]:
                raise ValueError(f"Original source blob differs at {key}")
            if document.get("vacancyEvidence"):
                vacancy = read(DOCS / "unified" / document["vacancyEvidence"])
                if (vacancy["canonicalId"] != row[1] or vacancy["reservation"] != document["reservation"]
                        or vacancy["previousDisposition"] != row[3] or vacancy["executableGeometryMatches"]):
                    raise ValueError(f"Original vacancy evidence differs at {key}")
            row[3] = "provisional"
            row[4] = evidence(path, "rows", index)
            row[5] = [relative_source, blob, record["sourceRef"]]
            row[7] = document["reservation"]
    repairs_path = DOCS / "unified/physical-source-repairs.json"
    if repairs_path.exists():
        repairs = read(repairs_path)
        if repairs.get("schema") != "mythwrought.unified-physical-source-repairs.v1":
            raise ValueError("Unknown physical source repair schema")
        repaired_slots = set()
        for record in repairs["rows"]:
            key = record["slot"]
            row = output[key]
            prior = record["predecessor"]
            if (key in repaired_slots or row[1] != record["canonicalId"] or not row[5]
                    or row[3] not in ("source-reported", "provisional")
                    or row[5][:2] != [prior["sourcePath"], prior["sourceBlob"]]):
                raise ValueError(f"Physical repair conflicts with the inherited source at {key}")
            repaired_slots.add(key)
            previous_version = None
            seen_versions = {prior["version"]}
            for repair in [*record.get("priorRepairs", []), record]:
                if repair["predecessor"] != prior or repair["version"] in seen_versions:
                    raise ValueError(f"Physical repair history conflicts at {key}")
                native_previous = verify_physical_repair(repair, key, row[1])
                if previous_version and native_previous != previous_version:
                    raise ValueError(f"Physical repair evidence breaks the lineage at {key}")
                seen_versions.add(repair["version"])
                previous_version = repair["version"]
    return {
        "schema": "mythwrought.unified-building-ownership.v1",
        "owner": "Business Codex",
        "transfer": manifest["ownershipTransfer"],
        "historicalAllocationQuotas": quotas,
        "predecessorPublishedClassifications": list(PUBLISHED_COUNTS),
        "dispositions": dict(sorted(collections.Counter(row[3] for row in output.values()).items())),
        "columns": ["slot", "canonicalId", "predecessorBuilder", "disposition", "evidence",
                    "sourcePointer", "historicalIds", "reservation", "predecessorClassified"],
        "rows": [output[key] for key in sorted(output)],
    }


def serialize(ledger):
    rows = ledger.pop("rows")
    header = json.dumps(ledger, ensure_ascii=False, indent=2)[:-2]
    body = ",\n".join("    " + json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
    return header + ',\n  "rows": [\n' + body + "\n  ]\n}\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the checked-in ledger")
    ledger = make_ledger()
    print(json.dumps(ledger["dispositions"], sort_keys=True))
    contents = serialize(ledger)
    if parser.parse_args().check:
        if contents != OUTPUT.read_text():
            raise SystemExit("Unified ownership ledger differs from pinned evidence")
    else:
        OUTPUT.write_text(contents)
