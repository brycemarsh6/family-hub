import { ListsHome } from "@/components/ListsHome";
import { ListsSplit } from "@/components/ListsSplit";
import { TodoView } from "@/components/TodoView";
import { MANAGER_ROLES } from "@/lib/constants";
import { requireVerifiedUser } from "@/lib/dal";
import { loadHouseholdPeople } from "@/lib/householdPeople";
import { canUsePrivate } from "@/lib/lists/access";
import { loadListsForViewer } from "@/lib/listsRead";
import { LISTS_PAGE_TITLE } from "@/lib/listVocabulary";
import { tabletMayCompleteAnyTask } from "@/lib/tabletRules";
import { loadTodoCounts, loadTodoForViewer } from "@/lib/todoRead";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

/**
 * The To-do list (Quick Lists L3): every open task in the family, grouped by
 * when it is due. `canManage` and `isTablet` are derived as the Calendar's
 * search page does, only to decide which controls are drawn; the task actions
 * check the session themselves.
 */
export default async function TodoPage() {
  const user = await requireVerifiedUser();
  const canManage = MANAGER_ROLES.includes(user.role);
  const isTablet = tabletMayCompleteAnyTask(user.role);
  const viewer = { userId: user.userId, role: user.role };
  // The household is read once and handed to the cards' counts and the filter sheet.
  const [todo, lists, filterPeople] = await Promise.all([
    loadTodoForViewer(viewer),
    loadListsForViewer(viewer),
    loadHouseholdPeople(),
  ]);
  const todoCounts = await loadTodoCounts(viewer, filterPeople);

  return (
    <ListsSplit
      phone="right"
      left={
        <>
          {/* The page's h1 on a phone is the To-do title, so this one only shows beside it. */}
          <h1 className="mb-4 text-2xl font-bold tracking-tight">{LISTS_PAGE_TITLE}</h1>
          <ListsHome lists={lists} canUsePrivate={canUsePrivate(user.role)} todoCounts={todoCounts} todoActive />
        </>
      }
      right={
        <TodoView
          today={todo.today}
          groups={todo.groups}
          done={todo.done}
          people={todo.people}
          filterPeople={filterPeople}
          currentUserId={user.userId}
          canManage={canManage}
          isTablet={isTablet}
        />
      }
    />
  );
}
