# Maestro E2E flows

Flows in this directory drive the **debug** build (`appId: com.werisit.app.debug`) on a
connected Android device or emulator. Use `run-tests.sh` from the repo root to build/install
and run a flow, or `maestro test .maestro/<flow>.yaml` directly against an already-installed
debug APK.

## Pre-deploy run (recommended before any release)

Run the fully-automated flows as a whole-directory pass:

```
maestro test .maestro/breadcrumb-navigation-test.yaml \
             .maestro/create-item-test.yaml \
             .maestro/delete-item-test.yaml \
             .maestro/edit-item-test.yaml \
             .maestro/search-filter-test.yaml
```

or `./run-tests.sh` with no `--test` argument to run everything in `.maestro/` — but see the
warning below first.

## `subscription-purchase-test.yaml` — semi-automated, human required

This flow drives a **real Google Play sandbox purchase**. It is **not** fully automated:

- **Account**: run it only while the `test-account@example.com` sandbox tester account
  (see `AGENTS.md`) is signed in on the device. The flow does **not** `clearState` — doing so
  would sign the account out and land on the login screen instead of the app's list view.
- **Human step required**: when the flow reaches the Google Play purchase sheet, Maestro
  cannot interact with it (it's a system UI surface outside the app). The flow pauses there;
  an operator must manually complete the sandbox purchase on the device, then let the flow
  resume once the purchase sheet closes and the app returns to the foreground.
- **Never** include `subscription-purchase-test.yaml` in an unattended whole-directory
  `maestro test .maestro/` run (CI or otherwise) — it will hang or fail waiting for the human
  step. Always run it explicitly and by itself:

  ```
  maestro test .maestro/subscription-purchase-test.yaml
  ```

  or `./run-tests.sh --test subscription-purchase-test.yaml`, with an operator present for
  the purchase step.
