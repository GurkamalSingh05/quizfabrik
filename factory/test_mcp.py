import io, unittest
from unittest.mock import patch
import isolated_agent as agent
from quiz_mcp import search_past_tasks

class ToolTests(unittest.TestCase):
    def test_bad_arguments(self):
        for term in ('', 'x'*61, None, 'point; DELETE t'):
            with self.assertRaises(ValueError):
                search_past_tasks(term,'test')

    def test_normal_task(self):
        with patch.object(agent,'attempt') as run:
            agent.isolated(None,'Edit quiz.js',io.StringIO())
            run.assert_called_once()
            self.assertFalse(run.call_args.args[4])

    @patch('isolated_agent.Path.read_text',return_value='private-token')
    @patch('isolated_agent.search_past_tasks')
    @patch('isolated_agent.attempt')
    def test_one_call(self,run,search,key):
        run.return_value={'status':'search_past_tasks','term':'point'}
        search.return_value=[[12,'Point',['quiz/quiz.js']]]
        agent.isolated(None,'search_past_tasks',io.StringIO())
        search.assert_called_once_with('point','private-token')
        self.assertEqual(run.call_args.args[4:],(False,search.return_value))
        self.assertNotIn('private-token',str(run.call_args_list))

    @patch('isolated_agent.Path.read_text',return_value='private-token')
    @patch('isolated_agent.search_past_tasks')
    @patch('isolated_agent.attempt')
    def test_fail_closed(self,run,search,key):
        for status,error in [('skip',None),('search_past_tasks',None),('search_past_tasks',TimeoutError)]:
            run.reset_mock()
            run.return_value={'status':status,'term':'point'}
            search.return_value=[]
            search.side_effect=error
            result=agent.isolated(None,'search_past_tasks',io.StringIO())
            self.assertEqual(result['status'],'question')
            run.assert_called_once()
