export const categories = ['technology','education','society','politics','environment','ethics','economics','science','other'] as const;
export type Category = typeof categories[number];
export type Status = 'scheduled'|'open'|'voting'|'completed';
export type Stance = 'for'|'against';
export type Opinion = Stance|'undecided';
export type Relation = 'support'|'challenge';
export type VoteValue = 'helpful'|'unhelpful';
export interface PublicUser { _id:string; name:string; username:string; avatar:string|null }
export interface User extends PublicUser { email:string; role:'user'|'admin'; createdAt:string; updatedAt:string }
export interface Debate { _id:string; title:string; description:string; category:Category; type:'community'|'daily'; creatorId:string|null; status:Status; rules:string[]; startsAt:string; votingStartsAt:string; endsAt:string; dailyDate:string|null; createdAt:string; updatedAt:string }
export interface Pagination { page:number; limit:number; total:number; totalPages:number }
export interface DebateList { debates:Debate[]; pagination:Pagination }
export interface Participant { _id:string; debateId:string; userId:string; stance:Stance; hasContributed:boolean; joinedAt:string; user?:PublicUser|null }
export interface Argument { _id:string; debateId:string; authorId:string; author:PublicUser|null; parentId:string|null; stance:Stance; relation:Relation; title:string; content:string; sources:string[]; depth:number; replyCount:number; hasVotes:boolean; createdAt:string; updatedAt:string }
export interface ArgumentNode extends Argument { children:ArgumentNode[] }
export interface ArgumentList { arguments:Argument[]; pagination:Pagination }
export interface Stats { participants:{total:number;for:number;against:number}; arguments:{total:number;for:number;against:number} }
export interface MyVotes { initial:Opinion|null; final:Opinion|null; argumentVotes:{argumentId:string;value:VoteValue}[] }
export interface ArgumentVoteCount { argumentId:string; helpful:number; unhelpful:number; total:number; score:number }
export interface Counts { for:number; against:number; undecided:number; total:number }
export interface Result { debateId:string; title:string; endedAt:string; winner:Stance|'draw'|'inconclusive'; minimumDecisiveVotes:number; decisiveVotes:number; initial:Counts; final:Counts; opinionShift:{matchedVoters:number;changedOpinions:number;changedPercentage:number|null;initial:Counts;final:Counts;percentagePointChange:Record<Opinion,number|null>;mostPersuasiveSide:Stance|null;transitions:Record<Opinion,Record<Opinion,number>>}; bestArgument:(ArgumentVoteCount & {title:string;stance:Stance;authorId:string;author:PublicUser|null})|null }
export type PointReason='argument_quality'|'best_argument'|'daily_participation';
export interface Reputation {total:number;breakdown:Record<PointReason,number>;bestArguments:number}
export interface Profile {user:PublicUser & {createdAt:string};reputation:Reputation;statistics:{debatesJoined:number;argumentsSubmitted:number;bestArguments:number};streak:{current:number;longest:number;totalDays:number;lastDate:string|null};recentDebates:(Pick<Debate,'_id'|'title'|'category'|'type'|'status'> & {stance:Stance;joinedAt:string})[]}
export interface PointTransaction {_id:string;debateId:string;argumentId:string|null;reason:PointReason;points:number;earnedAt:string;awardedAt:string}
export interface Report {_id:string;argumentId:string;debateId:string;reporterId:string;reason:string;description:string;status:'pending'|'reviewed'|'dismissed';argumentSnapshot:{title:string;content:string};reviewNote?:string;createdAt:string}
