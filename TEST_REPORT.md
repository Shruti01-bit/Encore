# Test Report

Generated on 2026-12-11 by running both test suites locally.

| Suite | Tool | Result | Coverage |
|-------|------|--------|----------|
| Backend (`backend/tests`) | Pytest 8 on **PostgreSQL 16** | **120 passed**, 0 failed | 95% of `app/` statements |
| Frontend (`frontend/src/test`) | Vitest 5 + React Testing Library | **60 passed**, 0 failed | not measured |

The backend tests run against a real PostgreSQL test database (not SQLite or an in-memory DB), so
constraints, row locks and the concurrency tests behave exactly as in production.

**Check that the concurrency tests catch overselling.** As a check, the `SELECT ... FOR UPDATE` lock
in `booking_service.book_tickets` was removed temporarily and `tests/test_concurrency.py` was re-run:
12 parallel requests for 5 seats then produced **6** bookings, and two tests failed. With the lock
restored, all tests pass again.

How to reproduce:

```powershell
cd backend
pytest -v --cov=app --cov-report=term-missing
```

```powershell
cd frontend
npm test -- --reporter=verbose
```

## Backend — `pytest -v --cov=app`

```text
============================= test session starts =============================
platform win32 -- Python 3.12.14, pytest-8.3.5, pluggy-1.7.0 -- <venv>\Scripts\python.exe
rootdir: <project>\backend
configfile: pytest.ini
testpaths: tests
plugins: anyio-4.16.0, cov-6.1.1
collecting ... collected 120 items

tests/test_auth_api.py::TestRegister::test_creates_normal_user_and_never_returns_password PASSED [  0%]
tests/test_auth_api.py::TestRegister::test_email_is_normalised_to_lower_case PASSED [  1%]
tests/test_auth_api.py::TestRegister::test_duplicate_email_is_rejected_case_insensitively PASSED [  2%]
tests/test_auth_api.py::TestRegister::test_cannot_self_register_as_admin PASSED [  3%]
tests/test_auth_api.py::TestRegister::test_invalid_input_is_rejected[overrides0] PASSED [  4%]
tests/test_auth_api.py::TestRegister::test_invalid_input_is_rejected[overrides1] PASSED [  5%]
tests/test_auth_api.py::TestRegister::test_invalid_input_is_rejected[overrides2] PASSED [  5%]
tests/test_auth_api.py::TestRegister::test_invalid_input_is_rejected[overrides3] PASSED [  6%]
tests/test_auth_api.py::TestRegister::test_invalid_input_is_rejected[overrides4] PASSED [  7%]
tests/test_auth_api.py::TestLogin::test_valid_credentials_return_token_and_user PASSED [  8%]
tests/test_auth_api.py::TestLogin::test_token_from_login_grants_access_to_protected_endpoint PASSED [  9%]
tests/test_auth_api.py::TestLogin::test_login_is_case_insensitive_on_email PASSED [ 10%]
tests/test_auth_api.py::TestLogin::test_wrong_password_is_rejected PASSED [ 10%]
tests/test_auth_api.py::TestLogin::test_unknown_email_gets_the_same_error PASSED [ 11%]
tests/test_auth_api.py::TestLogin::test_admin_login_reports_admin_role PASSED [ 12%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[get-/api/events] PASSED [ 13%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[get-/api/events/search] PASSED [ 14%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[get-/api/events/1] PASSED [ 15%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[post-/api/events/1/book] PASSED [ 15%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[get-/api/bookings/me] PASSED [ 16%]
tests/test_auth_api.py::TestProtectedEndpoints::test_require_a_token[post-/api/bookings/1/cancel] PASSED [ 17%]
tests/test_auth_api.py::TestProtectedEndpoints::test_garbage_token_is_rejected PASSED [ 18%]
tests/test_auth_api.py::TestProtectedEndpoints::test_token_of_deleted_user_is_rejected PASSED [ 19%]
tests/test_bookings_api.py::TestBookTickets::test_successful_booking_is_stored_with_all_details PASSED [ 20%]
tests/test_bookings_api.py::TestBookTickets::test_seats_decrease_by_tickets_booked PASSED [ 20%]
tests/test_bookings_api.py::TestBookTickets::test_booking_every_remaining_seat_is_allowed PASSED [ 21%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[0] PASSED [ 22%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[-1] PASSED [ 23%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[2.5] PASSED [ 24%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[2] PASSED [ 25%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[None] PASSED [ 25%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[True] PASSED [ 26%]
tests/test_bookings_api.py::TestBookTickets::test_invalid_ticket_quantity_is_rejected_and_seats_unchanged[tickets6] PASSED [ 27%]
tests/test_bookings_api.py::TestBookTickets::test_missing_ticket_field_is_rejected PASSED [ 28%]
tests/test_bookings_api.py::TestBookTickets::test_more_tickets_than_available_is_rejected_and_seats_unchanged PASSED [ 29%]
tests/test_bookings_api.py::TestBookTickets::test_sold_out_event_cannot_be_booked PASSED [ 30%]
tests/test_bookings_api.py::TestBookTickets::test_past_event_cannot_be_booked_and_seats_unchanged PASSED [ 30%]
tests/test_bookings_api.py::TestBookTickets::test_unknown_event_returns_404 PASSED [ 31%]
tests/test_bookings_api.py::TestBookTickets::test_anonymous_cannot_book PASSED [ 32%]
tests/test_bookings_api.py::TestBookTickets::test_later_price_change_does_not_alter_existing_booking PASSED [ 33%]
tests/test_bookings_api.py::TestMyBookings::test_lists_only_my_bookings_newest_first PASSED [ 34%]
tests/test_bookings_api.py::TestMyBookings::test_empty_list_when_user_has_no_bookings PASSED [ 35%]
tests/test_bookings_api.py::TestMyBookings::test_includes_cancelled_bookings_and_cancellability PASSED [ 35%]
tests/test_bookings_api.py::TestMyBookings::test_booking_for_started_event_is_not_cancellable PASSED [ 36%]
tests/test_bookings_api.py::TestCancelBooking::test_owner_cancels_and_seats_are_restored PASSED [ 37%]
tests/test_bookings_api.py::TestCancelBooking::test_another_user_cannot_cancel PASSED [ 38%]
tests/test_bookings_api.py::TestCancelBooking::test_admin_cannot_cancel_someone_elses_booking PASSED [ 39%]
tests/test_bookings_api.py::TestCancelBooking::test_booking_cannot_be_cancelled_twice PASSED [ 40%]
tests/test_bookings_api.py::TestCancelBooking::test_cannot_cancel_after_event_started PASSED [ 40%]
tests/test_bookings_api.py::TestCancelBooking::test_unknown_booking_returns_404 PASSED [ 41%]
tests/test_bookings_api.py::TestCancelBooking::test_anonymous_cannot_cancel PASSED [ 42%]
tests/test_concurrency.py::test_concurrent_bookings_never_oversell PASSED [ 43%]
tests/test_concurrency.py::test_concurrent_multi_ticket_bookings_respect_remaining_seats PASSED [ 44%]
tests/test_concurrency.py::test_concurrent_cancellations_restore_seats_only_once PASSED [ 45%]
tests/test_events_api.py::TestCreateEvent::test_admin_creates_event PASSED [ 45%]
tests/test_events_api.py::TestCreateEvent::test_event_code_is_trimmed_and_upper_cased PASSED [ 46%]
tests/test_events_api.py::TestCreateEvent::test_normal_user_is_forbidden PASSED [ 47%]
tests/test_events_api.py::TestCreateEvent::test_anonymous_is_unauthorised PASSED [ 48%]
tests/test_events_api.py::TestCreateEvent::test_duplicate_event_code_is_rejected PASSED [ 49%]
tests/test_events_api.py::TestCreateEvent::test_duplicate_code_check_ignores_case PASSED [ 50%]
tests/test_events_api.py::TestCreateEvent::test_past_date_is_rejected PASSED [ 50%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides0] PASSED [ 51%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides1] PASSED [ 52%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides2] PASSED [ 53%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides3] PASSED [ 54%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides4] PASSED [ 55%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides5] PASSED [ 55%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides6] PASSED [ 56%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides7] PASSED [ 57%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides8] PASSED [ 58%]
tests/test_events_api.py::TestCreateEvent::test_invalid_fields_are_rejected[overrides9] PASSED [ 59%]
tests/test_events_api.py::TestCreateEvent::test_missing_field_is_rejected PASSED [ 60%]
tests/test_events_api.py::TestListAndGetEvents::test_lists_only_upcoming_events_soonest_first PASSED [ 60%]
tests/test_events_api.py::TestListAndGetEvents::test_sold_out_upcoming_events_are_still_listed PASSED [ 61%]
tests/test_events_api.py::TestListAndGetEvents::test_get_single_event PASSED [ 62%]
tests/test_events_api.py::TestListAndGetEvents::test_get_unknown_event_returns_404 PASSED [ 63%]
tests/test_events_api.py::TestSearchEvents::test_no_filters_returns_all_upcoming PASSED [ 64%]
tests/test_events_api.py::TestSearchEvents::test_by_partial_name_ignoring_case PASSED [ 65%]
tests/test_events_api.py::TestSearchEvents::test_by_venue PASSED         [ 65%]
tests/test_events_api.py::TestSearchEvents::test_by_category PASSED      [ 66%]
tests/test_events_api.py::TestSearchEvents::test_by_date_range PASSED    [ 67%]
tests/test_events_api.py::TestSearchEvents::test_by_price_range PASSED   [ 68%]
tests/test_events_api.py::TestSearchEvents::test_filters_combine PASSED  [ 69%]
tests/test_events_api.py::TestSearchEvents::test_like_wildcards_in_input_are_literal PASSED [ 70%]
tests/test_events_api.py::TestSearchEvents::test_invalid_filters_are_rejected[params0] PASSED [ 70%]
tests/test_events_api.py::TestSearchEvents::test_invalid_filters_are_rejected[params1] PASSED [ 71%]
tests/test_events_api.py::TestSearchEvents::test_invalid_filters_are_rejected[params2] PASSED [ 72%]
tests/test_events_api.py::TestSearchEvents::test_invalid_filters_are_rejected[params3] PASSED [ 73%]
tests/test_events_api.py::TestUpdateEvent::test_admin_updates_details PASSED [ 74%]
tests/test_events_api.py::TestUpdateEvent::test_normal_user_is_forbidden PASSED [ 75%]
tests/test_events_api.py::TestUpdateEvent::test_changing_to_an_existing_code_is_rejected PASSED [ 75%]
tests/test_events_api.py::TestUpdateEvent::test_keeping_its_own_code_is_allowed PASSED [ 76%]
tests/test_events_api.py::TestUpdateEvent::test_seats_cannot_be_changed_through_update PASSED [ 77%]
tests/test_events_api.py::TestUpdateEvent::test_empty_update_is_rejected PASSED [ 78%]
tests/test_events_api.py::TestUpdateEvent::test_moving_event_into_the_past_is_rejected PASSED [ 79%]
tests/test_events_api.py::TestUpdateEvent::test_unknown_event_returns_404 PASSED [ 80%]
tests/test_events_api.py::TestDeleteEvent::test_admin_deletes_event PASSED [ 80%]
tests/test_events_api.py::TestDeleteEvent::test_normal_user_is_forbidden PASSED [ 81%]
tests/test_events_api.py::TestDeleteEvent::test_unknown_event_returns_404 PASSED [ 82%]
tests/test_events_api.py::TestDeleteEvent::test_event_with_confirmed_bookings_cannot_be_deleted PASSED [ 83%]
tests/test_events_api.py::TestDeleteEvent::test_event_with_only_cancelled_bookings_can_be_deleted PASSED [ 84%]
tests/test_events_api.py::TestAddSeats::test_admin_adds_seats PASSED     [ 85%]
tests/test_events_api.py::TestAddSeats::test_adding_seats_reopens_sold_out_event PASSED [ 85%]
tests/test_events_api.py::TestAddSeats::test_normal_user_is_forbidden PASSED [ 86%]
tests/test_events_api.py::TestAddSeats::test_invalid_seat_count_is_rejected[0] PASSED [ 87%]
tests/test_events_api.py::TestAddSeats::test_invalid_seat_count_is_rejected[-3] PASSED [ 88%]
tests/test_events_api.py::TestAddSeats::test_invalid_seat_count_is_rejected[2.5] PASSED [ 89%]
tests/test_events_api.py::TestAddSeats::test_invalid_seat_count_is_rejected[10] PASSED [ 90%]
tests/test_events_api.py::TestAddSeats::test_invalid_seat_count_is_rejected[None] PASSED [ 90%]
tests/test_events_api.py::TestAddSeats::test_unknown_event_returns_404 PASSED [ 91%]
tests/test_security.py::test_password_is_hashed_not_stored_in_plain_text PASSED [ 92%]
tests/test_security.py::test_verify_password_accepts_correct_and_rejects_wrong_password PASSED [ 93%]
tests/test_security.py::test_same_password_hashes_differently_each_time PASSED [ 94%]
tests/test_security.py::test_access_token_round_trip_returns_user_id PASSED [ 95%]
tests/test_security.py::test_tampered_token_is_rejected PASSED           [ 95%]
tests/test_security.py::test_token_signed_with_another_key_is_rejected PASSED [ 96%]
tests/test_security.py::test_expired_token_is_rejected PASSED            [ 97%]
tests/test_seed.py::test_creates_admin_with_hashed_password PASSED       [ 98%]
tests/test_seed.py::test_promotes_an_existing_user_to_admin PASSED       [ 99%]
tests/test_seed.py::test_sample_events_are_upcoming_and_added_only_once PASSED [100%]

============================== warnings summary ===============================
..\..\..\..\..\..\..\<venv>\Lib\site-packages\starlette\testclient.py:37
  <venv>\Lib\site-packages\starlette\testclient.py:37: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    _PortalFactoryType = typing.Callable[[], typing.ContextManager[anyio.abc.BlockingPortal]]

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
=============================== tests coverage ================================
______________ coverage: platform win32, python 3.12.14-final-0 _______________

Name                              Stmts   Miss  Cover   Missing
---------------------------------------------------------------
app\__init__.py                       0      0   100%
app\core\__init__.py                  0      0   100%
app\core\config.py                   16      0   100%
app\core\deps.py                     26      0   100%
app\core\exceptions.py               15      0   100%
app\core\security.py                 24      2    92%   18-19
app\database.py                      15      0   100%
app\main.py                          22      1    95%   38
app\models\__init__.py                4      0   100%
app\models\booking.py                22      0   100%
app\models\event.py                  20      0   100%
app\models\user.py                   21      0   100%
app\routers\__init__.py               0      0   100%
app\routers\auth.py                  12      0   100%
app\routers\bookings.py              16      0   100%
app\routers\events.py                35      0   100%
app\schemas\__init__.py               0      0   100%
app\schemas\auth.py                  25      0   100%
app\schemas\booking.py               28      0   100%
app\schemas\event.py                 82      2    98%   18, 72
app\seed.py                          55     16    71%   46, 50, 73-87, 91
app\services\__init__.py              0      0   100%
app\services\auth_service.py         28      3    89%   23-25
app\services\booking_service.py      51      1    98%   18
app\services\event_service.py        85      3    96%   24-26
app\utils\__init__.py                 0      0   100%
app\utils\time.py                     3      0   100%
---------------------------------------------------------------
TOTAL                               605     28    95%
======================= 120 passed, 1 warning in 39.03s =======================
```

## Frontend — `vitest run --reporter=verbose`

```text

 RUN  v5.1.2 <project>/frontend

 ✓ src/test/admin.test.jsx > Admin dashboard > lists events with summary numbers 117ms
 ✓ src/test/myBookings.test.jsx > My Bookings page > shows an empty state when the user has no bookings 182ms
 ✓ src/test/myBookings.test.jsx > My Bookings page > shows Cancel only on bookings that can still be cancelled 91ms
 ✓ src/test/auth.test.jsx > Login page > shows validation messages and does not call the API when fields are empty 231ms
 ✓ src/test/admin.test.jsx > Admin dashboard > deletes an event after confirmation 215ms
 ✓ src/test/myBookings.test.jsx > My Bookings page > cancels a booking after confirmation and shows the new status 88ms
 ✓ src/test/events.test.jsx > Events homepage > shows a loading state, then every upcoming event 219ms
 ✓ src/test/events.test.jsx > Events homepage > shows an empty state when there are no events 26ms
 ✓ src/test/booking.test.jsx > Ticket booking page > updates the total as the ticket count changes 362ms
 ✓ src/test/admin.test.jsx > Admin dashboard > shows why a delete was refused 92ms
 ✓ src/test/myBookings.test.jsx > My Bookings page > does nothing when the user dismisses the confirmation 91ms
 ✓ src/test/myBookings.test.jsx > My Bookings page > shows the API error if cancellation is refused 94ms
 ✓ src/test/events.test.jsx > Events homepage > shows an error with a retry button when loading fails 82ms
 ✓ src/test/events.test.jsx > Events homepage > disables Book for sold-out and started events only 42ms
 ✓ src/test/booking.test.jsx > Ticket booking page > rejects 0 tickets without calling the API 157ms
 ✓ src/test/events.test.jsx > Events homepage > opens the booking page from the Book button 77ms
 ✓ src/test/admin.test.jsx > Admin dashboard > adds seats to an event 160ms
 ✓ src/test/booking.test.jsx > Ticket booking page > rejects 6 tickets without calling the API 155ms
 ✓ src/test/auth.test.jsx > Login page > logs in, stores the token and opens the events page 506ms
 ✓ src/test/booking.test.jsx > Ticket booking page > books the tickets and shows a confirmation 163ms
 ✓ src/test/booking.test.jsx > Ticket booking page > shows the API error when seats ran out meanwhile, and refreshes the seat count 140ms
 ✓ src/test/booking.test.jsx > Ticket booking page > does not offer booking for a sold-out event 15ms
 ✓ src/test/booking.test.jsx > Ticket booking page > does not offer booking for an event that has started 16ms
 ✓ src/test/events.test.jsx > Events homepage > searches with the chosen filters and can clear them 492ms
 ✓ src/test/auth.test.jsx > Login page > shows the server error for wrong credentials 401ms
 ✓ src/test/events.test.jsx > Events homepage > rejects an inverted price range without calling the API 254ms
 ✓ src/test/events.test.jsx > Event details page > shows the event and a Book tickets link 30ms
 ✓ src/test/events.test.jsx > Event details page > shows a 404 message for an unknown event 13ms
 ✓ src/test/admin.test.jsx > Create and edit event > validates the form, then sends a well-formed payload 1100ms
 ✓ src/test/auth.test.jsx > Registration page > validates the form before calling the API 796ms
 ✓ src/test/admin.test.jsx > Create and edit event > shows a duplicate event code error from the API 1007ms
 ✓ src/test/admin.test.jsx > Create and edit event > loads an event for editing and saves changes without touching seats 186ms
stderr | src/test/navigation.test.jsx > Navigation and route guards > shows user links but no Admin link to a normal user
An update to EventsPage inside a test was not wrapped in act(...).

When testing, code that causes React state updates should be wrapped into act(...):

act(() => {
  /* fire events that update state */
});
/* assert on the output */

This ensures that you're testing the behavior the user would see in the browser. Learn more at https://react.dev/link/wrap-tests-with-act

 ✓ src/test/auth.test.jsx > Registration page > registers and sends the user to log in with a success message 868ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > sends anonymous visitors to the login page 108ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > shows user links but no Admin link to a normal user 21ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > redirects a normal user away from admin pages 25ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > lets an admin open the dashboard from the nav 60ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > navigates to My Bookings 34ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > logs out and returns to the login page 62ms
 ✓ src/test/navigation.test.jsx > Navigation and route guards > shows a not-found page for unknown URLs 5ms
 ✓ src/test/format.test.js > bookingBlockReason > allows booking an upcoming event with seats 2ms
 ✓ src/test/format.test.js > bookingBlockReason > blocks a sold-out event 0ms
 ✓ src/test/format.test.js > bookingBlockReason > blocks an event that has started, even with seats left 0ms
 ✓ src/test/format.test.js > date helpers > round-trips a datetime-local value through ISO 0ms
 ✓ src/test/format.test.js > date helpers > turns a date into the start and end of that local day 2ms
 ✓ src/test/format.test.js > validateTickets > rejects "" 0ms
 ✓ src/test/format.test.js > validateTickets > rejects "0" 0ms
 ✓ src/test/format.test.js > validateTickets > rejects "-2" 0ms
 ✓ src/test/format.test.js > validateTickets > rejects "1.5" 0ms
 ✓ src/test/format.test.js > validateTickets > rejects "6" 0ms
 ✓ src/test/format.test.js > validateTickets > accepts a whole number within the seats available 0ms
 ✓ src/test/format.test.js > validateRegistration > accepts valid input 1ms
 ✓ src/test/format.test.js > validateRegistration > reports every problem 0ms
 ✓ src/test/format.test.js > validateEvent > accepts a valid event 0ms
 ✓ src/test/format.test.js > validateEvent > rejects bad codes, past dates, bad prices and bad seats 0ms
 ✓ src/test/format.test.js > validateEvent > does not require seats when editing 0ms
 ✓ src/test/format.test.js > getErrorMessage > uses a string detail from the API 0ms
 ✓ src/test/format.test.js > getErrorMessage > summarises a validation error list 0ms
 ✓ src/test/format.test.js > getErrorMessage > explains when the server cannot be reached 0ms
 ✓ src/test/auth.test.jsx > Registration page > shows a duplicate email error from the API 841ms

 Test Files  7 passed (7)
      Tests  60 passed (60)
   Start at  11:35:41
   Duration  7.33s (environment 44%, tests 32%, import 13%, setup 10%, transform 1%)

Environment  jsdom was created 7 times · 13.36s total, 44% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
```
