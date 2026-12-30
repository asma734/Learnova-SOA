import tn.formation.progress.service.Rules;

public class RulesTest {
    static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    public static void main(String[] args) {
        check(Rules.percent(1, 3) == 33);
        check(!Rules.completed(2, 3) && Rules.completed(3, 3) && !Rules.completed(0, 0));
        check(!Rules.passed(null) && !Rules.passed(59) && Rules.passed(60));
        System.out.println("RulesTest OK");
    }
}
