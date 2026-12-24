# clash.py : run from anywhere: python3 -I <kit>/scripts/clash.py [prefix ...]
# With prefixes (for example: old- fix-) only worktrees whose folder name starts with one are read;
# give the prefixes of the batch that is running, or worktrees of rounds already merged add noise.
# Lists NEW files and component names that two worktrees under .work/worktrees share, or that main already has.
# Run it whenever a lesson of a batch finishes, and before joining the worktrees.
import subprocess, os, re, glob, collections, sys
PRE=tuple(sys.argv[1:])
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))
REG=re.compile(r"register(?:Component|Builder|Behaviour|Template)?\(\s*['\"]([^'\"]+)['\"]")
main_names=collections.defaultdict(list)
for f in glob.glob(ROOT+'/app/src/**/*.js',recursive=True):
    for n in REG.findall(open(f,encoding='utf8',errors='ignore').read()): main_names[n].append(os.path.relpath(f,ROOT))
files=collections.defaultdict(list); names=collections.defaultdict(set); stages=collections.defaultdict(set)
for d in sorted(glob.glob(ROOT+'/.work/worktrees/*')):
    s=os.path.basename(d)
    if s.endswith('-all') or not os.path.isdir(d) or (PRE and not s.startswith(PRE)): continue  # '-all' = a combined test copy
    out=subprocess.run(['git','-C',d,'status','--porcelain','--untracked-files=all'],capture_output=True,text=True).stdout
    for l in out.splitlines():
        if not l.startswith('??'): continue
        f=l[3:]
        if f=='node_modules' or f.endswith('server.log') or f.endswith('nohup.out'): continue
        files[f].append(s)
        if f.startswith('app/src/') and f.endswith('.js'):
            for n in REG.findall(open(os.path.join(d,f),encoding='utf8',errors='ignore').read()): names[n].add(s)
print('-- same NEW file in two worktrees:'); k=0
for f,w in sorted(files.items()):
    if len(w)>1: print('  ',f,':',' '.join(w)); k+=1
print('   none' if not k else '')
print('-- same registered name in two worktrees:'); k=0
for n,w in sorted(names.items()):
    if len(w)>1: print('  ',n,':',' '.join(sorted(w))); k+=1
print('   none' if not k else '')
print('-- NEW file registers a name main already has:'); k=0
for n,w in sorted(names.items()):
    if n in main_names: print('  ',n,':',main_names[n][0],'<-',' '.join(sorted(w))); k+=1
print('   none' if not k else '')
print('(new files %d, registered names %d)'%(len(files),len(names)))
