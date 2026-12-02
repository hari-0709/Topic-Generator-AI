import os
from dotenv import load_dotenv
from supabase import create_client
load_dotenv(override=True)
def get_supabase(token=None):
    client = create_client(os.environ['SUPABASE_URL'].strip(), os.environ['SUPABASE_KEY'].strip())
    if token:
        client.postgrest.auth(token)
    return client
if __name__ == '__main__':
    print(get_supabase().table('topics').select('id').limit(1).execute().data)
