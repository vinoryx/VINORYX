# Where VINORYX source and release records live

The active native application lives in the private VINORYX Sites project. The public GitHub repository stores the web entry, handoff tools and the encrypted V49, V150 and candidate snapshot. Restore a private checkout to work with the application or its native HTML fixtures. [Native recovery](SOURCE_RECOVERY_V49.md)

The VINORYX Space records approved product and design decisions. Include the affected version, source commit and tests in each PR, and record relevant decisions in the work log. [VINORYX Space](https://chatgpt.com/space/page_d3984beeb44081919a30c963c7fd115b) · [Work log](WORK_LOG.md)

Confirm the active deployment in Sites when preparing a release. Check the version ledger for the status of each archived baseline and the manifest for the candidate SHA. [Version ledger](VERSION_LEDGER.csv) · [Archive manifest](../recovery/native/manifest.json)

The owner retains production account, deal, database and device state through the existing storage systems. Keep independent backups of the GitHub repository and its offline recovery key. [Backups](BACKUPS_AND_PORTABILITY.md)
