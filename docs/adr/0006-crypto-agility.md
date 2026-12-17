# 0006: Crypto-agility and post-quantum guidance

Status: Accepted
Date: 2026-12-17

## Context

NIST published its first post-quantum standards (FIPS 203, 204 and 205) in August 2024, and NIST IR
8547 proposes deprecating quantum-vulnerable public-key algorithms after 2030 and disallowing them
after 2035. Projects started now will live through that migration, and data recorded today can be
decrypted later. See the design, section 7.2. Split from ADR 0005.

## Options considered

1. Say nothing: the harness stays silent on a risk with fixed dates.
2. Prescribe algorithms per project: precise, but goes stale and depends on each runtime's support.
3. Guide towards agility: no hand-rolled primitives, algorithm choices in one configuration point,
   an inventory of cryptographic use, reviewer checks for new quantum-vulnerable key generation and
   weak hashes, and per-stack support facts recorded in stack packs with versions and sources.

## Decision

Option 3. Every date and standard in the guide cites NIST; the status and wording of NIST IR 8547
(draft or final) are confirmed before the guide is written.

## Consequences

- The security guide gains a crypto-agility section in both locales (0.4).
- `adapt-harness` generates `docs/crypto-inventory.md`; `qa-reviewer` gains the matching checks.
- Algorithm and library support claims live in stack packs, so they age visibly instead of silently.
