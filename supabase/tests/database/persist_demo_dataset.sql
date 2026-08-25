begin;

set local role service_role;

do $test$
declare
  test_dataset jsonb := $dataset$
  {
    "restaurant": {
      "id": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "name": "Test restoranas",
      "locale": "lt-LT",
      "currency": "EUR",
      "timezone": "Europe/Vilnius"
    },
    "cameras": [{
      "id": "11111111-1111-4111-8111-111111111111",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "name": "Test camera",
      "source": "browser"
    }],
    "tables": [{
      "id": "22222222-2222-4222-8222-222222222222",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "number": 1,
      "capacity": 4
    }],
    "visits": [{
      "id": "33333333-3333-4333-8333-333333333333",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "tableId": "22222222-2222-4222-8222-222222222222",
      "seatedAt": "2026-08-18T18:00:00.000+03:00",
      "departedAt": "2026-08-18T19:00:00.000+03:00",
      "guestCount": 2
    }],
    "orders": [{
      "id": "44444444-4444-4444-8444-444444444444",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "visitId": "33333333-3333-4333-8333-333333333333",
      "openedAt": "2026-08-18T18:05:00.000+03:00",
      "closedAt": "2026-08-18T18:55:00.000+03:00",
      "status": "paid",
      "subtotalCents": 5000,
      "discountCents": 0,
      "taxCents": 1000,
      "totalCents": 6000,
      "refundedCents": 0
    }],
    "staffShifts": [{
      "id": "55555555-5555-4555-8555-555555555555",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "role": "server",
      "scheduledStart": "2026-08-18T11:00:00.000+03:00",
      "scheduledEnd": "2026-08-18T23:00:00.000+03:00",
      "actualStart": "2026-08-18T11:00:00.000+03:00",
      "actualEnd": "2026-08-18T23:00:00.000+03:00",
      "hourlyCostCents": 900
    }],
    "tickets": [{
      "id": "66666666-6666-4666-8666-666666666666",
      "orderId": "44444444-4444-4444-8444-444444444444",
      "station": "kitchen",
      "sentAt": "2026-08-18T18:10:00.000+03:00",
      "readyAt": "2026-08-18T18:20:00.000+03:00"
    }],
    "reviews": [{
      "id": "77777777-7777-4777-8777-777777777777",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "occurredAt": "2026-08-18T21:00:00.000+03:00",
      "rating": 5,
      "textLt": "Puikus ir dėmesingas aptarnavimas.",
      "sentiment": "positive",
      "topics": ["service_speed"]
    }],
    "events": [{
      "id": "88888888-8888-4888-8888-888888888888",
      "dedupeKey": "test:guest-seated",
      "restaurantId": "2b1f3a41-ace2-55e3-ac0a-aaa7d1b02fa0",
      "cameraId": "11111111-1111-4111-8111-111111111111",
      "tableId": "22222222-2222-4222-8222-222222222222",
      "type": "guest_seated",
      "occurredAt": "2026-08-18T18:00:00.000+03:00",
      "ingestedAt": "2026-08-18T18:00:00.000+03:00",
      "source": "manual_fixture",
      "confidence": 1,
      "payload": {"visitId": "33333333-3333-4333-8333-333333333333"}
    }]
  }
  $dataset$::jsonb;
begin
  perform public.persist_demo_dataset(test_dataset);
  perform public.persist_demo_dataset(test_dataset);

  if (select count(*) from public.orders) <> 1 then
    raise exception 'Repeated persistence created duplicate orders';
  end if;

  if (select count(*) from public.operational_events) <> 1 then
    raise exception 'Repeated persistence created duplicate events';
  end if;
end
$test$;

rollback;
