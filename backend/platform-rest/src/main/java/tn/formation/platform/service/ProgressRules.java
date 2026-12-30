package tn.formation.platform.service;

import com.fasterxml.jackson.databind.JsonNode;
import tn.formation.platform.service.PlatformService.Failure;

final class ProgressRules {
    private ProgressRules() {}
    private static Failure invalid(String message) { return new Failure(400,message); }
    static int total(int actual, JsonNode supplied) {
        if(actual<1 || !supplied.isIntegralNumber() || !supplied.canConvertToInt() || supplied.intValue()!=actual)
            throw invalid("totalLessons incompatible avec le cours");
        return actual;
    }
    static void lesson(int number,int stored,int actual) {
        if(stored!=actual || number<1 || number>actual) throw invalid("Leçon invalide");
    }
    static int score(JsonNode value) {
        if(!value.isIntegralNumber() || !value.canConvertToInt() || value.intValue()<0 || value.intValue()>100)
            throw invalid("Score invalide");
        return value.intValue();
    }
}
