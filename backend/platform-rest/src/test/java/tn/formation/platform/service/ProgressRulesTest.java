package tn.formation.platform.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ProgressRulesTest {
    private final ObjectMapper json=new ObjectMapper();
    // Also permits running the same assertions without the Surefire provider offline.
    public static void main(String[] args) throws Exception {
        var test=new ProgressRulesTest();
        test.totalsMatchCourse(); test.lessonNumbersFollowCourse(); test.scoresAreWholePercentages();
        System.out.println("PASS 3 groupes de tests de progression");
    }
    @Test void totalsMatchCourse() throws Exception {
        assertEquals(3,ProgressRules.total(3,json.readTree("3")));
        for(String value:new String[]{"0","2","4","3.5","\"3\"","null","2147483648"})
            assertThrows(PlatformService.Failure.class,()->ProgressRules.total(3,json.readTree(value)));
        assertThrows(PlatformService.Failure.class,()->ProgressRules.total(0,json.readTree("0")));
    }
    @Test void lessonNumbersFollowCourse() {
        assertDoesNotThrow(()->ProgressRules.lesson(1,3,3));
        assertDoesNotThrow(()->ProgressRules.lesson(3,3,3));
        assertThrows(PlatformService.Failure.class,()->ProgressRules.lesson(0,3,3));
        assertThrows(PlatformService.Failure.class,()->ProgressRules.lesson(4,3,3));
        assertThrows(PlatformService.Failure.class,()->ProgressRules.lesson(1,4,3));
    }
    @Test void scoresAreWholePercentages() throws Exception {
        assertEquals(0,ProgressRules.score(json.readTree("0")));
        assertEquals(100,ProgressRules.score(json.readTree("100")));
        for(String value:new String[]{"-1","101","80.5","\"80\"","null"})
            assertThrows(PlatformService.Failure.class,()->ProgressRules.score(json.readTree(value)));
    }
}
