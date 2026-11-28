package com.paperdesk.launcher.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PanchangaApiTest {
    /** A response from GET /v1/institutions/sringeri_sharada_peetham/days/2026-03-31. */
    private val sample = "{\"date\": \"2026-03-31\", \"samvatsara\": \"PARABHAVA\", \"ayana\": \"UTTARAYANA\", \"ritu\": \"VASANTA\", \"masa\": \"CHAITRA\", \"paksha\": \"SHUKLA\", \"tithi\": \"TRAYODASHI\", \"vara\": \"TUESDAY\", \"nakshatra\": \"PURVA PHALGUNI\", \"yoga\": \"GANDA\", \"karana\": \"TAITILA\", \"source\": \"SRINGERI SHARADA PEETHAM\", \"institution_id\": \"sringeri_sharada_peetham\", \"publication_id\": \"sringeri_2026_27\", \"verification_status\": \"pending\", \"dataset_status\": \"draft_extraction_cross_checked\", \"derived\": [\"ayana\", \"ritu\"], \"sunrise\": \"2026-03-31T06:33:00.000+05:30\", \"sunset\": \"2026-03-31T18:39:00.000+05:30\", \"display_kn\": {\"samvatsara\": \"ಪರಾಭವನಾಮ ಸಂವತ್ಸರ\", \"masa\": \"ಚೈತ್ರಃ\", \"paksha\": \"ಶುಕ್ಲಃ\", \"tithi\": \"ತ್ರಯೋದಶೀ\", \"nakshatra\": \"ಪೂರ್ವಫಲ್ಗುನೀ\", \"yoga\": \"ಗಂಡಃ\", \"karana\": \"ತೈತಿಲಃ\"}}"

    @Test
    fun readsAnInstitutionDayInTheStoreFormat() {
        val day = PanchangaStore.parseApi(sample, "2026-03-31")!!
        assertEquals("PARABHAVA", day.samvatsara)
        assertEquals("CHAITRA", day.masa)
        assertEquals("SHUKLA", day.paksha)
        assertEquals("TRAYODASHI", day.tithi)
        assertEquals("TUESDAY", day.vara)
        assertEquals("PURVA PHALGUNI", day.nakshatra)
        assertEquals("GANDA", day.yoga)
        assertEquals("TAITILA", day.karana)
        assertEquals("VASANTA", day.ritu)
        assertEquals("UTTARAYANA", day.ayana)
    }

    @Test
    fun rejectsAnotherDateOrADayWithoutTithi() {
        assertNull(PanchangaStore.parseApi(sample, "2026-04-01"))
        assertNull(PanchangaStore.parseApi("{\"date\": \"2026-03-31\", \"masa\": \"CHAITRA\"}", "2026-03-31"))
        assertNull(PanchangaStore.parseApi("not json", "2026-03-31"))
    }

    @Test
    fun buildsTheInstitutionDayUrl() {
        assertEquals(
            "https://api.example.org/v1/institutions/sringeri_sharada_peetham/days/2026-03-31",
            PanchangaStore.apiUrl("https://api.example.org/", PanchangaTraditions.SRINGERI, "2026-03-31")
        )
    }
}
