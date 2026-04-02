# Open Authoring Schema

This document defines the open authoring direction of QuartoInteract before and during the Lua-filter stage.

## Goal

Interactive activities must no longer be hardcoded lecture-by-lecture in TypeScript source files.
Instead, instructors should be able to define activities through:

- inline JSON in QMD, or
- file-based configuration paths

The framework then resolves those definitions into one stable manifest and one stable runtime contract.

## Supported activity categories

- quiz
- poll
- code

## Quiz / Poll

Quiz and poll activities may be defined:

- inline in QMD, or
- in a JSON file referenced from QMD

Both forms resolve to the same runtime activity shape.

## Code

Code activities are file-based by design.
A code activity may reference:

- a starter code file
- a harness template file
- a tests JSON file
- a timeout value
- a peer preview limit

## Runtime contract

The frontend runtime still works with stable attributes such as:

- `data-qi-activity-id`
- `data-qi-activity-type`

The authoring layer becomes more flexible, but the runtime contract stays stable.

## Generated manifest

During render, the authoring layer generates:

- `generated/activity-manifest.json`

This manifest is the source of truth used by:

- the server-side execution layer
- the teacher dashboard navigation metadata
- contract validation