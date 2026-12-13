# Security policy

## Supported versions

| Version                           | Security fixes |
| --------------------------------- | -------------- |
| 1.x (`@tristandenyer/clone-form`) | Yes            |
| 0.x script (`legacy/es6/`)        | Yes            |
| jQuery version (`legacy/jquery/`) | Yes            |

## Reporting a vulnerability

Please report security problems privately, not in a public issue:

1. Open the repository's [Security tab](https://github.com/tristandenyer/clone-section-of-form-ES6-or-jQuery/security).
2. Choose **Report a vulnerability**.

Include the version, what an attacker could do, and the steps or code that show it. The report stays private until a fix is released.

## How releases are protected

- npm packages are published only by the release workflow in this repository, through npm trusted publishing. No npm token is stored in GitHub.
- Every published version has an npm provenance statement that links it to the workflow run that built it. Check it with `npm audit signatures`.
- GitHub Actions in the workflows are pinned to commit hashes.
