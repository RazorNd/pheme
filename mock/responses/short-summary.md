# Short answer

Yes, this can be done as a small incremental change.

Minimum sequence:

1. Lock down the stream event contract.
2. Add configurable delays.
3. Connect the NDJSON stream to an `Observable`.

After that, the frontend can validate real-time behavior without a real backend.
